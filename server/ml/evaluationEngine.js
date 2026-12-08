const MLPrediction = require('../models/MLPrediction');
const MLModel = require('../models/MLModel');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Festival = require('../models/Festival');
const Campaign = require('../models/Campaign');

/**
 * ACTUAL VS PREDICTED EVALUATION ENGINE
 * Backtests stored predictions against actual store outcomes.
 * Computes:
 * - MAE (Mean Absolute Error)
 * - RMSE (Root Mean Squared Error)
 * - MAPE (Mean Absolute Percentage Error)
 */

async function evaluatePredictions() {
  const now = new Date();
  
  // Find predictions whose forecast date has arrived and haven't been evaluated yet
  const pendingPredictions = await MLPrediction.find({
    forecastDate: { $lte: now },
    actualValue: null,
  });

  let evaluatedCount = 0;

  for (const pred of pendingPredictions) {
    let actual = null;

    if (pred.modelType === 'SALES_FORECAST') {
      // Find actual sales on that forecast date
      const targetDate = new Date(pred.forecastDate);
      const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
      const endOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);

      const daySales = await Sale.find({
        createdAt: { $gte: startOfDay, $lte: endOfDay },
        paymentStatus: { $nin: ['Cancelled', 'Refunded'] },
      }).lean();

      if (pred.unit === 'INR') {
        actual = daySales.reduce((acc, s) => acc + (s.grandTotal || s.totalAmount || 0), 0);
      } else if (pred.unit === 'orders') {
        actual = daySales.length;
      }
    } else if (pred.modelType === 'DEMAND_FORECAST' && pred.entityId) {
      // Find units sold for this product between prediction creation and forecast date
      const pSales = await Sale.find({
        createdAt: { $gte: pred.createdAt, $lte: pred.forecastDate },
        paymentStatus: { $nin: ['Cancelled', 'Refunded'] },
      }).lean();

      let unitsSold = 0;
      pSales.forEach((s) => {
        if (Array.isArray(s.items)) {
          s.items.forEach((it) => {
            if (String(it.productId || it.product) === String(pred.entityId)) {
              unitsSold += Number(it.quantity || 0);
            }
          });
        }
      });
      actual = unitsSold;
    } else if (pred.modelType === 'CAMPAIGN_FORECAST' && pred.entityId) {
      const festival = await Festival.findById(pred.entityId).lean();
      const campaign = await Campaign.findById(pred.entityId).lean();
      const source = festival || campaign;
      if (source && source.actualRevenue > 0) {
        actual = source.actualRevenue;
      }
    }

    if (actual !== null) {
      const absErr = Math.abs(actual - pred.predictedValue);
      const pctErr = actual > 0 ? Math.round((absErr / actual) * 10000) / 100 : 0;

      pred.actualValue = actual;
      pred.evaluatedAt = new Date();
      pred.absoluteError = absErr;
      pred.percentageError = pctErr;
      await pred.save();
      evaluatedCount++;
    }
  }

  // Calculate overall metrics across all evaluated predictions
  const evaluated = await MLPrediction.find({ actualValue: { $ne: null } }).lean();

  if (evaluated.length === 0) {
    return {
      status: 'NO_EVALUATIONS_YET',
      message: 'No completed predictions available for historical audit.',
      totalEvaluated: 0,
      metrics: null,
    };
  }

  const n = evaluated.length;
  const sumAbsErr = evaluated.reduce((acc, p) => acc + (p.absoluteError || 0), 0);
  const sumSqErr = evaluated.reduce((acc, p) => acc + Math.pow(p.absoluteError || 0, 2), 0);
  const sumPctErr = evaluated.reduce((acc, p) => acc + (p.percentageError || 0), 0);

  const mae = Math.round((sumAbsErr / n) * 100) / 100;
  const rmse = Math.round(Math.sqrt(sumSqErr / n) * 100) / 100;
  const mape = Math.round((sumPctErr / n) * 100) / 100;

  // Update Model Registry validation scores
  await MLModel.updateMany(
    { modelId: 'sales-forecast-ols-v1' },
    { $set: { validationMetric: 'MAPE', validationScore: mape, lastTrainedAt: new Date() } }
  );

  return {
    status: 'READY',
    newlyEvaluatedCount: evaluatedCount,
    totalHistoricalEvaluated: n,
    metrics: {
      MAE: mae,
      RMSE: rmse,
      MAPE: `${mape}%`,
    },
    sampleEvaluations: evaluated.slice(-10).map((p) => ({
      predictionId: p.predictionId,
      modelType: p.modelType,
      entityName: p.entityName,
      forecastDate: p.forecastDate,
      predictedValue: p.predictedValue,
      actualValue: p.actualValue,
      absoluteError: p.absoluteError,
      percentageError: `${p.percentageError}%`,
      unit: p.unit,
    })),
    auditedAt: new Date(),
  };
}

module.exports = {
  evaluatePredictions,
};
