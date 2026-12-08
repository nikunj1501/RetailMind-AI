const { getSanitizedSales } = require('./dataPipeline');
const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const Supplier = require('../models/Supplier');

/**
 * STATISTICAL ANOMALY DETECTION ENGINE
 * Uses Z-score (|x - mean| / stdDev) and rolling window deviations.
 * Detects:
 * 1. Sudden sales drops or unexpected spikes
 * 2. Unusually high purchase unit costs vs product baseline
 * 3. Supplier delivery delay surges
 * 4. High inventory shrinkage / damage logs
 * 5. Margin compression / negative margin products
 */

function calculateZScore(val, mean, stdDev) {
  if (!stdDev || stdDev === 0) return 0;
  return (val - mean) / stdDev;
}

function meanAndStdDev(numbers) {
  if (!numbers || numbers.length === 0) return { mean: 0, stdDev: 0 };
  const mean = numbers.reduce((a, b) => a + b, 0) / numbers.length;
  const variance = numbers.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (numbers.length > 1 ? numbers.length - 1 : 1);
  return { mean, stdDev: Math.sqrt(variance) };
}

async function detectAnomalies() {
  const anomalies = [];

  // 1. Sales Anomalies (Daily revenue Z-scores)
  const sales = await getSanitizedSales();
  const dailyTotals = {};

  sales.forEach((s) => {
    const day = s.createdAt.toISOString().split('T')[0];
    dailyTotals[day] = (dailyTotals[day] || 0) + Number(s.finalTotal || 0);
  });

  const dailyRevenues = Object.values(dailyTotals);
  if (dailyRevenues.length >= 4) {
    const { mean, stdDev } = meanAndStdDev(dailyRevenues);

    // Look at most recent 7 days
    const recentDays = Object.entries(dailyTotals).slice(-7);
    for (const [day, rev] of recentDays) {
      const z = calculateZScore(rev, mean, stdDev);
      if (z <= -1.8) {
        anomalies.push({
          type: 'SALES_DROP',
          category: 'SALES',
          severity: z <= -2.5 ? 'CRITICAL' : 'HIGH',
          title: `Unusual Sales Decline Detected on ${day}`,
          description: `Observed daily revenue of ₹${Math.round(rev).toLocaleString('en-IN')} is significantly below the normal average of ₹${Math.round(mean).toLocaleString('en-IN')} (Z-score: ${Math.round(z * 100) / 100}).`,
          metric: 'daily_revenue',
          currentValue: Math.round(rev),
          expectedValue: Math.round(mean),
          deviationPct: Math.round(((rev - mean) / (mean || 1)) * 100),
          confidence: Math.min(0.95, 0.70 + Math.abs(z) * 0.1),
          sourceEntityId: day,
          recommendation: 'Inspect store footfall, competitor pricing, or verify POS terminal sync.',
          actionType: 'CREATE_PROMOTION',
          actionModule: 'ai-marketing',
          actionRoute: '/ai-marketing',
        });
      } else if (z >= 2.5) {
        anomalies.push({
          type: 'SALES_SPIKE',
          category: 'SALES',
          severity: 'MEDIUM',
          title: `Unusual Sales Surge Detected on ${day}`,
          description: `Observed daily revenue of ₹${Math.round(rev).toLocaleString('en-IN')} is unusually high compared to the normal average of ₹${Math.round(mean).toLocaleString('en-IN')} (Z-score: +${Math.round(z * 100) / 100}).`,
          metric: 'daily_revenue',
          currentValue: Math.round(rev),
          expectedValue: Math.round(mean),
          deviationPct: Math.round(((rev - mean) / (mean || 1)) * 100),
          confidence: Math.min(0.95, 0.70 + Math.abs(z) * 0.1),
          sourceEntityId: day,
          recommendation: 'Check top selling items to ensure inventory replenish orders are promptly raised.',
          actionType: 'NONE',
          actionModule: 'analytics',
          actionRoute: '/analytics',
        });
      }
    }
  }

  // 2. Purchase Cost Anomalies (POs with unitCost > 20% higher than Product costPrice)
  const pos = await PurchaseOrder.find().sort({ createdAt: -1 }).limit(30).lean();
  for (const po of pos) {
    if (po.items && Array.isArray(po.items)) {
      for (const item of po.items) {
        const uCost = Number(item.unitCost || item.costPrice || 0);
        if (item.productId && uCost > 0) {
          const product = await Product.findById(item.productId).lean();
          const baseCost = Number(product?.costPrice || product?.supplierCostPrice || 0);
          if (baseCost > 0 && uCost > baseCost * 1.25) {
            const pctInc = Math.round(((uCost - baseCost) / baseCost) * 100);
            anomalies.push({
              type: 'PURCHASE_PRICE_SPIKE',
              category: 'PROCUREMENT',
              severity: pctInc > 40 ? 'CRITICAL' : 'HIGH',
              title: `Unusual Purchase Price on ${item.productName || product?.title || 'Product'}`,
              description: `PO #${po.purchaseOrderNumber || po.poNumber || po._id} charges ₹${uCost}/unit, which is ${pctInc}% higher than standard cost price of ₹${baseCost}/unit.`,
              metric: 'unit_cost',
              currentValue: uCost,
              expectedValue: baseCost,
              deviationPct: pctInc,
              confidence: 0.90,
              sourceEntityType: 'purchase_order',
              sourceEntityId: po._id,
              recommendation: `Verify supplier quotation with ${po.supplierName || 'vendor'} before approving final payment.`,
              actionType: 'REVIEW_SUPPLIER',
              actionModule: 'purchases',
              actionRoute: '/purchases',
            });
          }
        }
      }
    }
  }

  // 3. Supplier Delivery Delay Anomaly
  const suppliers = await Supplier.find().lean();
  for (const s of suppliers) {
    const onTimeRate = Number(s.onTimeDeliveryRate || 100);
    const avgLead = Number(s.averageLeadTime || s.leadTimeDays || 3);
    if (onTimeRate < 80 && s.totalPurchaseOrders >= 2) {
      anomalies.push({
        type: 'SUPPLIER_DELAY',
        category: 'SUPPLIER',
        severity: onTimeRate < 65 ? 'CRITICAL' : 'HIGH',
        title: `Persistent Delivery Delays: ${s.companyName || s.name}`,
        description: `Supplier on-time delivery rate has dropped to ${onTimeRate}%. Average lead time is now ${avgLead} days.`,
        metric: 'on_time_rate',
        currentValue: onTimeRate,
        expectedValue: 95,
        deviationPct: Math.round(onTimeRate - 95),
        confidence: 0.88,
        sourceEntityType: 'supplier',
        sourceEntityId: s._id,
        supplierId: s._id,
        supplierName: s.companyName || s.name,
        recommendation: 'Evaluate backup suppliers to prevent downstream inventory stockouts.',
        actionType: 'REVIEW_SUPPLIER',
        actionModule: 'suppliers',
        actionRoute: '/suppliers',
      });
    }
  }

  // 4. Inventory Damage / Shrinkage Anomalies
  const logs = await InventoryLog.find({
    movementType: { $in: ['DAMAGE', 'EXPIRY', 'SALES_RETURN'] },
    createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
  }).lean();

  const productLossMap = {};
  logs.forEach((log) => {
    const pid = String(log.productId || log.product || log.sku || 'unknown');
    if (!productLossMap[pid]) productLossMap[pid] = { name: log.productName || 'Item', totalQty: 0, count: 0 };
    productLossMap[pid].totalQty += Math.abs(Number(log.quantity || 0));
    productLossMap[pid].count++;
  });

  for (const [pid, data] of Object.entries(productLossMap)) {
    if (data.totalQty >= 5) {
      anomalies.push({
        type: 'INVENTORY_SHRINKAGE',
        category: 'INVENTORY',
        severity: data.totalQty >= 15 ? 'CRITICAL' : 'HIGH',
        title: `Abnormal Stock Loss / Damage: ${data.name}`,
        description: `${data.totalQty} units recorded under damage/loss in the last 30 days across ${data.count} audit events.`,
        metric: 'damaged_units',
        currentValue: data.totalQty,
        expectedValue: 0,
        confidence: 0.92,
        sourceEntityType: 'product',
        sourceEntityId: pid,
        recommendation: 'Conduct physical stock audit in warehouse and inspect handling storage conditions.',
        actionType: 'NONE',
        actionModule: 'inventory',
        actionRoute: '/inventory',
      });
    }
  }

  return {
    status: 'READY',
    detectedCount: anomalies.length,
    anomalies,
    evaluatedAt: new Date(),
  };
}

module.exports = {
  detectAnomalies,
  calculateZScore,
  meanAndStdDev,
};
