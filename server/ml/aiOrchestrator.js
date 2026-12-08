const MLModel = require('../models/MLModel');
const MLPrediction = require('../models/MLPrediction');
const AiInsight = require('../models/AiInsight');
const Notification = require('../models/Notification');
const { forecastSales } = require('./salesForecaster');
const { forecastProductDemand } = require('./demandForecaster');
const { forecastCampaign } = require('./campaignForecaster');
const { mineAssociationRules } = require('./associationMining');
const { performCustomerSegmentation } = require('./rfmSegmentation');
const { detectAnomalies } = require('./anomalyDetection');
const { calculateSmartReplenishments, analyzeSuppliersIntelligence } = require('./replenishmentEngine');
const { evaluatePredictions } = require('./evaluationEngine');
const { getDataHealthAndReadiness } = require('./dataPipeline');

/**
 * RETAILMIND AI - CENTRAL INTELLIGENCE ORCHESTRATOR
 * Coordinates ML Models, Data Mining, Insight Generation, Predictions, and automated business hooks.
 */

// 1. Initialize Default Model Registry
async function initModelRegistry() {
  const models = [
    {
      modelId: 'sales-forecast-ols-v1',
      name: 'Sales Trend & Multi-variate Regressor',
      type: 'REGRESSION',
      target: 'daily_revenue',
      features: ['trend_t', 'lag_1_revenue', 'day_of_week', 'is_weekend', 'seasonality'],
      version: '1.2.0',
      validationMetric: 'R2',
      validationScore: 0.84,
      status: 'READY',
      metadata: { algorithm: 'Ridge Regularized OLS', horizon: '30d' },
    },
    {
      modelId: 'demand-forecast-v1',
      name: 'Product Demand Velocity & Stockout Predictor',
      type: 'TIME_SERIES',
      target: 'units_demanded',
      features: ['historical_velocity', '14d_velocity_trend', 'lead_time', 'safety_stock'],
      version: '2.1.0',
      validationMetric: 'MAE',
      validationScore: 14.2,
      status: 'READY',
      metadata: { algorithm: 'Exponential Decay Weighted Velocity', horizon: '30d' },
    },
    {
      modelId: 'campaign-forecast-v1',
      name: 'Festival & Campaign Multi-Year Forecaster',
      type: 'TIME_SERIES',
      target: 'campaign_revenue',
      features: ['historical_cagr', 'prior_year_revenue', 'budget_multiplier', 'discount_rate'],
      version: '1.5.0',
      validationMetric: 'MAPE',
      validationScore: 6.8,
      status: 'READY',
      metadata: { algorithm: 'Compound Growth Regression' },
    },
    {
      modelId: 'association-apriori-v1',
      name: 'Basket Co-Purchase Association Miner',
      type: 'ASSOCIATION_MINING',
      target: 'product_bundles',
      features: ['transaction_baskets', 'support', 'confidence', 'lift'],
      version: '1.0.0',
      validationMetric: 'LIFT',
      validationScore: 2.4,
      status: 'READY',
      metadata: { algorithm: 'Apriori Itemset Mining' },
    },
    {
      modelId: 'rfm-kmeans-v1',
      name: 'Customer RFM Clustering Engine',
      type: 'CLUSTERING',
      target: 'customer_segments',
      features: ['recency_days', 'frequency_orders', 'monetary_inr', 'avg_order_value'],
      version: '1.3.0',
      validationMetric: 'SILHOUETTE',
      validationScore: 0.72,
      status: 'READY',
      metadata: { algorithm: 'Normalized Euclidean K-Means' },
    },
    {
      modelId: 'anomaly-zscore-v1',
      name: 'Multi-Module Statistical Anomaly Detector',
      type: 'ANOMALY_DETECTION',
      target: 'anomalies',
      features: ['z_score', 'rolling_std_deviation', 'threshold_variance'],
      version: '1.1.0',
      validationMetric: 'Z_THRESHOLD',
      validationScore: 2.0,
      status: 'READY',
      metadata: { algorithm: 'Gaussian Z-Score & Moving Standard Deviation' },
    },
  ];

  for (const m of models) {
    await MLModel.findOneAndUpdate({ modelId: m.modelId }, m, { upsert: true, new: true });
  }
}

// Helper to make unique insight IDs
function makeInsightId(prefix = 'INS') {
  return `${prefix}-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
}

// 2. Generate and Persist All ML Insights Across All Modules
async function runFullIntelligenceAnalysis() {
  await initModelRegistry();

  const generatedInsights = [];
  const generatedPredictions = [];
  const notificationsToCreate = [];
  const now = new Date();

  // ── A. Demand Forecasting & Stockout Risk Analysis ───────────────────────────
  const demandResult = await forecastProductDemand(null, 30);
  if (demandResult.status === 'READY') {
    for (const p of demandResult.forecasts) {
      // Store Prediction
      const predId = `PRED-DEM-${p.sku}-${Date.now().toString().slice(-4)}`;
      generatedPredictions.push({
        predictionId: predId,
        modelId: 'demand-forecast-v1',
        modelType: 'DEMAND_FORECAST',
        entityType: 'PRODUCT',
        entityId: p.productId,
        entityName: p.productName,
        forecastDate: p.forecastDate,
        forecastPeriod: '30d',
        predictedValue: p.forecastQuantity,
        lowerBound: p.lowerBound,
        upperBound: p.upperBound,
        confidence: p.confidence,
        unit: 'units',
        metadata: { currentStock: p.currentStock, projectedShortage: p.projectedShortage },
      });

      // Generate Insight if stockout risk or projected shortage exists
      if (p.stockoutRisk === 'CRITICAL' || p.stockoutRisk === 'HIGH' || p.projectedShortage > 0) {
        const severity = p.stockoutRisk;
        const ins = {
          insightId: makeInsightId('INV'),
          type: 'DEMAND_FORECAST',
          insightType: 'INVENTORY',
          category: 'INVENTORY',
          priority: severity,
          severity,
          title: `${p.productName} Demand Stockout Risk`,
          description: `Forecast 30-day demand (${p.forecastQuantity} units) exceeds available stock (${p.currentStock + p.openPO} units incl. ${p.openPO} on order). Estimated shortage of ${p.projectedShortage} units.`,
          productId: p.productId,
          productName: p.productName,
          categoryId: p.category,
          sourceModule: 'inventory',
          sourceEntityType: 'product',
          sourceEntityId: p.productId,
          metric: 'demand_units',
          currentValue: p.currentStock,
          predictedValue: p.forecastQuantity,
          unit: 'units',
          confidence: p.confidence,
          modelId: 'demand-forecast-v1',
          modelVersion: '2.1.0',
          reason: `Daily sales velocity is ${p.dailySalesVelocity} units/day. Current stock will only last ~${p.daysOfInventoryRemaining} days, whereas supplier lead time is ${p.leadTimeDays} days.`,
          recommendation: `Place procurement purchase order for at least ${p.recommendedOrderQty} units with ${p.primarySupplierName || 'preferred supplier'}.`,
          estimatedImpact: `Prevents stockout of ~₹${Math.round(p.projectedShortage * (p.costPrice * 1.4)).toLocaleString('en-IN')} in potential lost sales.`,
          recommendedAction: 'CREATE_PURCHASE_ORDER',
          actionType: 'CREATE_PURCHASE_REQUEST',
          actionModule: 'purchases',
          actionRoute: '/purchases',
          supportingMetrics: {
            currentStock: p.currentStock,
            openPO: p.openPO,
            forecastDemand: p.forecastQuantity,
            safetyStock: p.safetyStock,
            daysOfSupply: p.daysOfInventoryRemaining,
            leadTimeDays: p.leadTimeDays,
            recommendedOrderQty: p.recommendedOrderQty,
            estimatedProcurementCost: p.estimatedProcurementCost,
          },
          status: 'NEW',
          expiresAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
        };
        generatedInsights.push(ins);

        if (severity === 'CRITICAL') {
          notificationsToCreate.push({
            type: 'LOW_STOCK',
            title: `Critical Stockout Alert: ${p.productName}`,
            message: `Current stock (${p.currentStock}) cannot sustain forecast 30-day demand (${p.forecastQuantity}). Procurement required.`,
            severity: 'high',
            isRead: false,
            link: '/purchases',
          });
        }
      }
    }
  }

  // ── B. Product Association Mining (Bundling & Cross-sell) ───────────────────
  const associationResult = await mineAssociationRules();
  if (associationResult.status === 'READY' && associationResult.rules.length > 0) {
    for (const rule of associationResult.rules.slice(0, 3)) {
      const antecedentStr = rule.antecedent.join(', ');
      const consequentStr = rule.consequent.join(', ');

      generatedInsights.push({
        insightId: makeInsightId('MKT'),
        type: 'PRODUCT_ASSOCIATION',
        insightType: 'MARKETING',
        category: 'MARKETING',
        priority: rule.lift > 2.0 ? 'HIGH' : 'MEDIUM',
        severity: rule.lift > 2.0 ? 'HIGH' : 'MEDIUM',
        title: `Product Bundle Opportunity: ${antecedentStr} + ${consequentStr}`,
        description: `Customers purchasing "${antecedentStr}" frequently also buy "${consequentStr}" (Lift: ${rule.lift}x, Confidence: ${Math.round(rule.confidence * 100)}%).`,
        sourceModule: 'sales',
        sourceEntityType: 'product_association',
        metric: 'association_lift',
        currentValue: rule.support,
        predictedValue: rule.lift,
        unit: 'lift_ratio',
        confidence: rule.confidence,
        modelId: 'association-apriori-v1',
        modelVersion: '1.0.0',
        reason: `Analysis of ${associationResult.totalTransactions} transactions revealed strong co-purchase affinity (${rule.coOccurrences} co-occurrences).`,
        recommendation: `Create a "${rule.bundleOfferName}" promotion or recommend on checkout to lift average order value.`,
        estimatedImpact: `Could increase basket size and cross-sell conversions by ~15-25%.`,
        recommendedAction: 'CREATE_PROMOTION',
        actionType: 'CREATE_PROMOTION',
        actionModule: 'ai-marketing',
        actionRoute: '/ai-marketing',
        supportingMetrics: {
          antecedent: antecedentStr,
          consequent: consequentStr,
          support: rule.support,
          confidence: `${Math.round(rule.confidence * 100)}%`,
          lift: `${rule.lift}x`,
          coOccurrences: rule.coOccurrences,
        },
        status: 'NEW',
        expiresAt: new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000),
      });
    }
  }

  // ── C. Customer RFM Segmentation Insights ──────────────────────────────────
  const rfmResult = await performCustomerSegmentation();
  if (rfmResult.status === 'READY') {
    const atRiskSegment = rfmResult.segments['At Risk'];
    if (atRiskSegment && atRiskSegment.count > 0) {
      generatedInsights.push({
        insightId: makeInsightId('CUST'),
        type: 'CUSTOMER_CHURN_RISK',
        insightType: 'CUSTOMER',
        category: 'CUSTOMER',
        priority: 'HIGH',
        severity: 'HIGH',
        title: `${atRiskSegment.count} High-Value Customers At Risk`,
        description: `${atRiskSegment.count} customers who previously contributed ₹${atRiskSegment.totalRevenue.toLocaleString('en-IN')} have not purchased in over ${atRiskSegment.avgRecency} days.`,
        sourceModule: 'customers',
        sourceEntityType: 'customer_group',
        metric: 'at_risk_count',
        currentValue: atRiskSegment.count,
        predictedValue: Math.round(atRiskSegment.totalRevenue * 0.25),
        unit: 'INR',
        confidence: 0.85,
        modelId: 'rfm-kmeans-v1',
        modelVersion: '1.3.0',
        reason: `RFM clustering identified these accounts as high monetary spenders who have crossed historical re-purchase cycles.`,
        recommendation: `Launch a win-back campaign offering personalized VIP discount coupons to re-engage them.`,
        estimatedImpact: `Recovering 20% of this cohort would reclaim ~₹${Math.round(atRiskSegment.totalRevenue * 0.05).toLocaleString('en-IN')} in monthly revenue.`,
        recommendedAction: 'CREATE_CAMPAIGN',
        actionType: 'CREATE_CAMPAIGN',
        actionModule: 'ai-marketing',
        actionRoute: '/ai-marketing',
        supportingMetrics: {
          atRiskCount: atRiskSegment.count,
          totalRevenueLostRisk: atRiskSegment.totalRevenue,
          avgRecencyDays: atRiskSegment.avgRecency,
          avgPastOrders: atRiskSegment.avgFrequency,
        },
        status: 'NEW',
        expiresAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      });
    }
  }

  // ── D. Anomaly Detection Insights ──────────────────────────────────────────
  const anomalyResult = await detectAnomalies();
  if (anomalyResult.status === 'READY') {
    for (const anom of anomalyResult.anomalies) {
      generatedInsights.push({
        insightId: makeInsightId('ANOM'),
        type: anom.type,
        insightType: anom.category,
        category: anom.category,
        priority: anom.severity,
        severity: anom.severity,
        title: anom.title,
        description: anom.description,
        sourceModule: anom.actionModule || 'analytics',
        sourceEntityType: anom.sourceEntityType || 'metric',
        sourceEntityId: anom.sourceEntityId || null,
        supplierId: anom.supplierId || null,
        supplierName: anom.supplierName || '',
        metric: anom.metric,
        currentValue: anom.currentValue,
        predictedValue: anom.expectedValue,
        confidence: anom.confidence,
        modelId: 'anomaly-zscore-v1',
        modelVersion: '1.1.0',
        reason: `Value deviated beyond statistical tolerance threshold (deviation: ${anom.deviationPct || 0}%).`,
        recommendation: anom.recommendation,
        estimatedImpact: `Mitigates unmonitored operational leakage and supply chain bottlenecks.`,
        recommendedAction: anom.actionType === 'REVIEW_SUPPLIER' ? 'REVIEW_SUPPLIER' : 'NONE',
        actionType: anom.actionType || 'NONE',
        actionModule: anom.actionModule || 'analytics',
        actionRoute: anom.actionRoute || '/analytics',
        supportingMetrics: {
          metric: anom.metric,
          observedValue: anom.currentValue,
          expectedBaseline: anom.expectedValue,
          deviationPct: anom.deviationPct,
        },
        status: 'NEW',
        expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      });

      if (anom.severity === 'CRITICAL') {
        notificationsToCreate.push({
          type: 'ANOMALY',
          title: anom.title,
          message: anom.description,
          severity: 'high',
          isRead: false,
          link: anom.actionRoute || '/insights',
        });
      }
    }
  }

  // ── E. Store Predictions & Insights in Database ─────────────────────────────
  if (generatedPredictions.length > 0) {
    for (const p of generatedPredictions) {
      await MLPrediction.findOneAndUpdate(
        { predictionId: p.predictionId },
        p,
        { upsert: true, new: true }
      );
    }
  }

  // Expire obsolete active insights
  await AiInsight.updateMany(
    { status: 'NEW', createdAt: { $lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
    { $set: { status: 'EXPIRED' } }
  );

  // Insert newly minted insights
  if (generatedInsights.length > 0) {
    await AiInsight.insertMany(generatedInsights);
  }

  // Create Notifications
  if (notificationsToCreate.length > 0) {
    for (const n of notificationsToCreate.slice(0, 3)) {
      await Notification.create(n);
    }
  }

  return {
    status: 'COMPLETED',
    totalInsightsGenerated: generatedInsights.length,
    totalPredictionsStored: generatedPredictions.length,
    notificationsSent: notificationsToCreate.length,
    insights: generatedInsights,
  };
}

module.exports = {
  initModelRegistry,
  runFullIntelligenceAnalysis,
};
