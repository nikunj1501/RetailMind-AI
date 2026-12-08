const mongoose = require('mongoose');

const mlModelSchema = new mongoose.Schema(
  {
    modelId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ['REGRESSION', 'TIME_SERIES', 'CLUSTERING', 'ASSOCIATION_MINING', 'ANOMALY_DETECTION'],
    },
    target: { type: String, default: 'revenue' }, // e.g. 'revenue', 'units_sold', 'rfm_segment', 'anomaly_flag'
    features: [{ type: String }],
    version: { type: String, default: '1.0.0' },
    trainingStartDate: { type: Date, default: null },
    trainingEndDate: { type: Date, default: null },
    trainingRecords: { type: Number, default: 0 },
    validationMetric: { type: String, default: 'MAPE' }, // 'MAPE', 'MAE', 'RMSE', 'SILHOUETTE', 'ACCURACY'
    validationScore: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['READY', 'TRAINING', 'INSUFFICIENT_DATA', 'DEPRECATED'],
      default: 'READY',
    },
    lastTrainedAt: { type: Date, default: Date.now },
    nextTrainingAt: { type: Date, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

mlModelSchema.index({ type: 1, status: 1 });

module.exports = mongoose.model('MLModel', mlModelSchema, 'ml_models');
