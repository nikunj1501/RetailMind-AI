const mongoose = require('mongoose');

const aiInsightSchema = new mongoose.Schema(
  {
    insightId: { type: String, unique: true },
    type: { type: String, default: 'DEMAND_FORECAST' }, // DEMAND_FORECAST, SALES_ANOMALY, STOCKOUT_RISK, etc.
    insightType: {
      type: String,
      required: true,
      enum: ['INVENTORY', 'PROCUREMENT', 'SALES', 'PRODUCT', 'CUSTOMER', 'SUPPLIER', 'PROFIT', 'MARKETING', 'FESTIVAL', 'PRICING'],
    },
    category: { type: String, default: 'INVENTORY' }, // Alias / category grouping
    priority: {
      type: String,
      enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      default: 'MEDIUM'
    },
    severity: { type: String, default: 'MEDIUM' },
    title: { type: String, required: true },
    description: { type: String, default: '' },

    // References to business entities (all nullable)
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, default: '' },
    categoryId: { type: String, default: '' },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplierName: { type: String, default: '' },
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', default: null },

    // Source tracking
    sourceModule: { type: String, default: 'inventory' }, // 'inventory', 'sales', 'purchases', 'suppliers', 'marketing'
    sourceEntityType: { type: String, default: 'product' }, // 'product', 'customer', 'supplier', 'campaign'
    sourceEntityId: { type: mongoose.Schema.Types.Mixed, default: null },

    // Numerical Prediction Details
    metric: { type: String, default: '' }, // 'demand', 'revenue', 'margin', 'lead_time'
    currentValue: { type: Number, default: 0 },
    predictedValue: { type: Number, default: 0 },
    unit: { type: String, default: 'units' }, // 'units', 'INR', 'days', '%'
    forecastPeriod: { type: String, default: '30d' },
    confidence: { type: Number, default: 0.8 }, // 0.00 to 1.00 (e.g. 0.82)
    modelId: { type: String, default: 'demand-forecast-v1' },
    modelVersion: { type: String, default: '1.0.0' },

    // Structured data that supports the insight
    supportingMetrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    reason: { type: String, default: '' }, // The "WHY" explanation
    recommendation: { type: String, default: '' }, // The recommended action
    estimatedImpact: { type: String, default: '' },

    // Automated Action integration
    recommendedAction: { type: String, default: 'NONE' }, // 'CREATE_PURCHASE_ORDER', 'CREATE_CAMPAIGN', 'ADJUST_PRICE'
    actionType: {
      type: String,
      enum: ['CREATE_PURCHASE_REQUEST', 'CREATE_PURCHASE_ORDER', 'CREATE_CAMPAIGN', 'CREATE_PROMOTION', 'REVIEW_SUPPLIER', 'ADJUST_PRICE', 'NONE'],
      default: 'NONE'
    },
    actionModule: { type: String, default: 'purchases' }, // 'purchases', 'ai-marketing', 'festivals', 'inventory'
    actionRoute: { type: String, default: '/purchases' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },

    // Lifecycle
    status: {
      type: String,
      enum: ['NEW', 'REVIEWED', 'ACKNOWLEDGED', 'ACTIONED', 'ACTED_ON', 'RESOLVED', 'DISMISSED', 'EXPIRED'],
      default: 'NEW'
    },
    expiresAt: { type: Date, default: null },
    actedOnAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: String, default: null },
    resultingEntityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    resultingEntityType: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

aiInsightSchema.virtual('isActionable').get(function () {
  return (this.actionType !== 'NONE' || this.recommendedAction !== 'NONE') && this.status === 'NEW';
});

aiInsightSchema.virtual('priorityWeight').get(function () {
  const weights = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
  return weights[this.priority] || weights[this.severity] || 0;
});

// Index for efficient querying
aiInsightSchema.index({ status: 1, priority: 1, createdAt: -1 });
aiInsightSchema.index({ insightType: 1, status: 1 });
aiInsightSchema.index({ category: 1, status: 1 });

module.exports = mongoose.model('AiInsight', aiInsightSchema, 'ai_insights');
