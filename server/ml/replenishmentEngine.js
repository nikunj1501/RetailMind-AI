const { forecastProductDemand } = require('./demandForecaster');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');

/**
 * SMART REPLENISHMENT & SUPPLIER INTELLIGENCE ENGINE
 * 
 * Evaluates:
 * - 30-day demand forecast
 * - Current stock & open purchase orders
 * - Safety stock & lead times
 * - Supplier performance scores (on-time delivery, fulfillment rate, pricing)
 * 
 * Computes:
 * - Recommended Order Quantity (ROQ)
 * - Optimal supplier recommendation with estimated procurement cost & delivery ETA
 */

async function calculateSmartReplenishments() {
  const demandResult = await forecastProductDemand(null, 30);
  const products = demandResult.forecasts || [];
  const suppliers = await Supplier.find({ status: 'Active' }).lean();

  const supplierMap = {};
  suppliers.forEach((s) => {
    supplierMap[String(s._id)] = s;
  });

  const replenishmentRecommendations = [];

  for (const p of products) {
    if (p.projectedShortage > 0 || p.stockoutRisk === 'CRITICAL' || p.stockoutRisk === 'HIGH') {
      // Find candidate suppliers for this product
      let candidateSuppliers = [];
      if (p.primarySupplierId && supplierMap[String(p.primarySupplierId)]) {
        candidateSuppliers.push(supplierMap[String(p.primarySupplierId)]);
      }

      // Also search suppliers that supply this product's category
      suppliers.forEach((s) => {
        if (!candidateSuppliers.find((cs) => String(cs._id) === String(s._id))) {
          if (Array.isArray(s.categoriesSupplied) && s.categoriesSupplied.includes(p.category)) {
            candidateSuppliers.push(s);
          }
        }
      });

      if (candidateSuppliers.length === 0 && suppliers.length > 0) {
        candidateSuppliers = [suppliers[0]];
      }

      // Rank candidate suppliers: Score = (On-time % * 0.4) + (Fulfillment % * 0.3) + (Rating/5 * 30) - (Lead Time * 2)
      candidateSuppliers.sort((a, b) => {
        const scoreA = (Number(a.onTimeDeliveryRate || 95) * 0.4) + (Number(a.fulfillmentRate || 95) * 0.3) + ((Number(a.rating || 4.5) / 5) * 30) - (Number(a.averageLeadTime || a.leadTimeDays || 3) * 2);
        const scoreB = (Number(b.onTimeDeliveryRate || 95) * 0.4) + (Number(b.fulfillmentRate || 95) * 0.3) + ((Number(b.rating || 4.5) / 5) * 30) - (Number(b.averageLeadTime || b.leadTimeDays || 3) * 2);
        return scoreB - scoreA;
      });

      const bestSupplier = candidateSuppliers[0];
      const leadTime = bestSupplier ? Number(bestSupplier.averageLeadTime || bestSupplier.leadTimeDays || p.leadTimeDays || 3) : 3;
      const expectedDeliveryDate = new Date(Date.now() + leadTime * 24 * 60 * 60 * 1000);

      const orderQty = Math.max(p.recommendedOrderQty || 20, bestSupplier?.minimumOrderValue ? Math.ceil(bestSupplier.minimumOrderValue / (p.costPrice || 100)) : 10);
      const estCost = orderQty * (p.costPrice || 0);

      replenishmentRecommendations.push({
        productId: p.productId,
        productName: p.productName,
        sku: p.sku,
        category: p.category,
        currentStock: p.currentStock,
        openPO: p.openPO,
        forecastDemand30d: p.forecastQuantity,
        safetyStock: p.safetyStock,
        projectedShortage: p.projectedShortage,
        stockoutRisk: p.stockoutRisk,
        recommendedOrderQty: orderQty,
        unitCost: p.costPrice,
        estimatedTotalCost: estCost,
        recommendedSupplier: bestSupplier ? {
          supplierId: bestSupplier._id,
          name: bestSupplier.companyName || bestSupplier.name,
          rating: bestSupplier.rating || 4.8,
          onTimeDeliveryRate: bestSupplier.onTimeDeliveryRate || 96,
          leadTimeDays: leadTime,
        } : null,
        expectedDeliveryDate,
        reason: `30-day forecast demand (${p.forecastQuantity} units) exceeds available stock (${p.currentStock + p.openPO} units incl. open POs).`,
      });
    }
  }

  return {
    status: 'READY',
    recommendationsCount: replenishmentRecommendations.length,
    recommendations: replenishmentRecommendations,
    generatedAt: new Date(),
  };
}

/**
 * Detailed Supplier SCM Performance Intelligence
 */
async function analyzeSuppliersIntelligence() {
  const suppliers = await Supplier.find().lean();
  const pos = await PurchaseOrder.find().lean();

  const supplierMetrics = suppliers.map((s) => {
    const sPOs = pos.filter((po) => String(po.supplierId || po.supplier || '') === String(s._id));
    const totalOrders = sPOs.length;
    const completedOrders = sPOs.filter((po) => ['Received', 'RECEIVED', 'CLOSED'].includes(po.status)).length;
    const totalSpent = sPOs.reduce((acc, po) => acc + Number(po.totalAmount || po.totalCost || 0), 0);

    // Calculate actual delivery lead times where dates are logged
    const leadTimes = [];
    sPOs.forEach((po) => {
      if (po.dispatchDate && po.receivedDate) {
        const diff = Math.max(1, Math.round((new Date(po.receivedDate) - new Date(po.dispatchDate)) / (1000 * 60 * 60 * 24)));
        leadTimes.push(diff);
      }
    });

    const calculatedAvgLead = leadTimes.length > 0
      ? Math.round((leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length) * 10) / 10
      : Number(s.averageLeadTime || s.leadTimeDays || 3);

    return {
      supplierId: s._id,
      name: s.companyName || s.name,
      contactPerson: s.contactPerson,
      phone: s.phone,
      rating: s.rating || 4.8,
      onTimeDeliveryRate: s.onTimeDeliveryRate || 95,
      fulfillmentRate: s.fulfillmentRate || 98,
      leadTimeDays: calculatedAvgLead,
      totalOrders,
      completedOrders,
      totalSpendINR: totalSpent,
      categoriesSupplied: s.categoriesSupplied || [],
      riskLevel: (s.onTimeDeliveryRate || 95) < 80 ? 'HIGH' : (s.onTimeDeliveryRate || 95) < 90 ? 'MEDIUM' : 'LOW',
    };
  });

  return {
    status: 'READY',
    totalSuppliers: suppliers.length,
    suppliers: supplierMetrics,
    analyzedAt: new Date(),
  };
}

module.exports = {
  calculateSmartReplenishments,
  analyzeSuppliersIntelligence,
};
