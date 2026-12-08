const mongoose = require('mongoose');

const mlPredictionSchema = new mongoose.Schema(
  {
    predictionId: { type: String, unique: true },
    modelId: { type: String, required: true },
    modelType: {
      type: String,
      required: true,
      enum: ['SALES_FORECAST', 'DEMAND_FORECAST', 'CAMPAIGN_FORECAST', 'RFM_SEGMENT', 'ASSOCIATION', 'ANOMALY'],
    },
    entityType: {
      type: String,
      enum: ['STORE', 'BRANCH', 'PRODUCT', 'CATEGORY', 'CAMPAIGN', 'FESTIVAL', 'CUSTOMER', 'SUPPLIER'],
      default: 'STORE',
    },
    entityId: { type: mongoose.Schema.Types.Mixed, default: null },
    entityName: { type: String, default: '' },
    forecastDate: { type: Date, default: null },
    forecastPeriod: { type: String, default: '30d' }, // 'daily', 'weekly', 'monthly', 'quarterly', 'campaign'
    
    // Numerical Prediction Details
    predictedValue: { type: Number, required: true },
    lowerBound: { type: Number, default: 0 },
    upperBound: { type: Number, default: 0 },
    confidence: { type: Number, default: 0.8 }, // 0.00 to 1.00 (e.g. 0.82 for 82%)
    unit: { type: String, default: 'INR' }, // 'INR', 'units', 'orders', 'percentage'

    // Actual Outcome Tracking (Closed-loop evaluation)
    actualValue: { type: Number, default: null },
    evaluatedAt: { type: Date, default: null },
    absoluteError: { type: Number, default: null },
    percentageError: { type: Number, default: null }, // e.g. MAPE calculation

    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

mlPredictionSchema.index({ modelType: 1, entityId: 1, forecastDate: -1 });
mlPredictionSchema.index({ forecastDate: 1, actualValue: 1 });

module.exports = mongoose.model('MLPrediction', mlPredictionSchema, 'ml_predictions');
