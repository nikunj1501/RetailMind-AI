const { getSanitizedSales } = require('./dataPipeline');
const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');

/**
 * PRODUCT DEMAND FORECASTING ENGINE
 * 
 * Computes:
 * - Historical demand & sales velocity (units / day)
 * - Current stock & Open Purchase Orders
 * - Projected Shortage & Stockout Risk
 * - Recommended procurement order quantity
 */

async function forecastProductDemand(productId = null, horizonDays = 30) {
  const sales = await getSanitizedSales();
  const products = productId ? await Product.find({ _id: productId }).lean() : await Product.find().lean();
  
  if (products.length === 0) {
    return { status: 'NOT_FOUND', forecasts: [] };
  }

  // Fetch Open Purchase Orders
  const openPOs = await PurchaseOrder.find({
    status: { $in: ['Ordered', 'Acknowledged', 'In Transit', 'SENT_TO_SUPPLIER', 'ACKNOWLEDGED', 'DISPATCHED', 'IN_TRANSIT'] },
  }).lean();

  const openPoQtyMap = {};
  openPOs.forEach((po) => {
    if (Array.isArray(po.items)) {
      po.items.forEach((item) => {
        const pid = String(item.productId || item.product || '');
        if (pid) {
          openPoQtyMap[pid] = (openPoQtyMap[pid] || 0) + Number(item.quantity || item.orderedQuantity || 0);
        }
      });
    }
  });

  // Calculate historical sales timeline per product
  const productSalesMap = {};
  let earliestDate = null;
  let latestDate = null;

  sales.forEach((s) => {
    if (!earliestDate || s.createdAt < earliestDate) earliestDate = s.createdAt;
    if (!latestDate || s.createdAt > latestDate) latestDate = s.createdAt;

    if (Array.isArray(s.items)) {
      s.items.forEach((it) => {
        const pid = String(it.productId || it.product || '');
        if (pid) {
          if (!productSalesMap[pid]) {
            productSalesMap[pid] = { totalUnits: 0, totalRevenue: 0, saleDates: [] };
          }
          const qty = Number(it.quantity || 0);
          productSalesMap[pid].totalUnits += qty;
          productSalesMap[pid].totalRevenue += Number(it.subtotal || qty * (it.price || 0));
          productSalesMap[pid].saleDates.push({ date: s.createdAt, qty });
        }
      });
    }
  });

  const spanDays = earliestDate && latestDate
    ? Math.max(7, Math.round((latestDate.getTime() - earliestDate.getTime()) / (1000 * 60 * 60 * 24)))
    : 30;

  const forecasts = [];

  for (const prod of products) {
    const pid = String(prod._id);
    const pHistory = productSalesMap[pid] || { totalUnits: 0, totalRevenue: 0, saleDates: [] };
    
    // Historical velocity (units / day)
    const baseVelocity = pHistory.totalUnits / spanDays;
    
    // Recent trend velocity (last 14 days weight)
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const recentUnits = pHistory.saleDates
      .filter((d) => d.date >= fourteenDaysAgo)
      .reduce((a, b) => a + b.qty, 0);
    const recentVelocity = recentUnits / 14;

    // Weighted velocity = 65% recent velocity + 35% overall historical velocity
    const effectiveDailyVelocity = pHistory.totalUnits > 0
      ? (recentVelocity * 0.65) + (baseVelocity * 0.35)
      : 0;

    // Forecast demand for horizonDays
    const forecastQuantity = Math.max(0, Math.round(effectiveDailyVelocity * horizonDays));
    const marginOfError = Math.max(2, Math.round(forecastQuantity * 0.18));
    const lowerBound = Math.max(0, forecastQuantity - marginOfError);
    const upperBound = forecastQuantity + marginOfError;

    // Stockout risk assessment
    const currentStock = Number(prod.currentStock !== undefined ? prod.currentStock : (prod.stockQuantity || 0));
    const openPO = openPoQtyMap[pid] || 0;
    const safetyStock = Number(prod.safetyStock || 5);
    const reorderLevel = Number(prod.reorderLevel || prod.minStockAlertThreshold || 10);
    const leadTimeDays = Number(prod.leadTimeDays || 3);

    const projectedAvailableStock = currentStock + openPO;
    const projectedShortage = Math.max(0, (forecastQuantity + safetyStock) - projectedAvailableStock);
    
    const daysOfInventory = effectiveDailyVelocity > 0
      ? Math.round(currentStock / effectiveDailyVelocity)
      : (currentStock > 0 ? 999 : 0);

    const stockoutRisk = daysOfInventory <= leadTimeDays
      ? 'CRITICAL'
      : daysOfInventory <= leadTimeDays + 5
      ? 'HIGH'
      : projectedShortage > 0
      ? 'MEDIUM'
      : 'LOW';

    // Recommended procurement order quantity
    const recommendedOrderQty = projectedShortage > 0
      ? Math.max(prod.reorderQuantity || 20, projectedShortage)
      : 0;

    // Confidence
    const confidence = pHistory.totalUnits >= 10 ? 0.88 : pHistory.totalUnits >= 3 ? 0.75 : 0.60;

    forecasts.push({
      productId: prod._id,
      productName: prod.title || prod.name,
      sku: prod.sku,
      category: prod.categoryName || prod.category,
      currentStock,
      openPO,
      safetyStock,
      reorderLevel,
      leadTimeDays,
      historicalUnitsSold: pHistory.totalUnits,
      dailySalesVelocity: Math.round(effectiveDailyVelocity * 100) / 100,
      daysOfInventoryRemaining: daysOfInventory,
      forecastHorizonDays: horizonDays,
      forecastQuantity,
      lowerBound,
      upperBound,
      confidence,
      projectedShortage,
      stockoutRisk,
      recommendedOrderQty,
      primarySupplierId: prod.primarySupplierId || prod.preferredSupplierId || null,
      primarySupplierName: prod.primarySupplierName || 'Supplier',
      costPrice: prod.costPrice || prod.supplierCostPrice || 0,
      estimatedProcurementCost: recommendedOrderQty * (prod.costPrice || prod.supplierCostPrice || 0),
      forecastDate: new Date(Date.now() + horizonDays * 24 * 60 * 60 * 1000),
    });
  }

  // Sort by stockout risk (CRITICAL first, then projectedShortage descending)
  const riskWeights = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
  forecasts.sort((a, b) => (riskWeights[b.stockoutRisk] || 0) - (riskWeights[a.stockoutRisk] || 0) || b.projectedShortage - a.projectedShortage);

  return {
    status: 'READY',
    horizonDays,
    totalProductsAnalyzed: products.length,
    criticalStockoutRisksCount: forecasts.filter((f) => f.stockoutRisk === 'CRITICAL').length,
    forecasts,
    generatedAt: new Date(),
  };
}

module.exports = {
  forecastProductDemand,
};
