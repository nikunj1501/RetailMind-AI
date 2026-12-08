const mongoose = require('mongoose');

const festivalSchema = new mongoose.Schema(
  {
    festivalName: { type: String },
    name: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    date: { type: String, default: '' },
    description: { type: String, default: '' },
    // Campaign targeting
    targetCategoryIds: [{ type: mongoose.Schema.Types.Mixed }],
    targetCategory: { type: String, default: 'All Categories' },
    targetCustomerGroups: [{ type: String }],
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    categoryIds: [{ type: String }],
    // Offers
    suggestedDiscounts: { type: String, default: '' },
    discountPercentage: { type: Number, default: 15 },
    offers: {
      discountType: { type: String, enum: ['PERCENTAGE', 'FLAT', 'BOGO', 'BUNDLE'], default: 'PERCENTAGE' },
      discountValue: { type: Number, default: 0 },
      couponCode: { type: String, default: '' },
    },
    // Campaign planning
    budget: { type: Number, default: 0 },
    channels: [{ type: String }],
    aiSuggestedWhatsAppMessage: { type: String, default: '' },
    aiMarketingStrategy: { type: String, default: '' },
    aiStrategy: { type: mongoose.Schema.Types.Mixed, default: null }, // Structured AI strategy
    promotionIdea: { type: String, default: '' },
    campaignPlan: { type: String, default: '' },
    // Campaign lifecycle
    status: {
      type: String,
      enum: ['DRAFT', 'AI_PLANNING', 'PENDING_APPROVAL', 'APPROVED', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'ANALYSED', 'CANCELLED', 'Upcoming', 'Active', 'Completed'],
      default: 'DRAFT'
    },
    // Performance (populated after campaign completes)
    expectedRevenue: { type: Number, default: 0 },
    actualRevenue: { type: Number, default: 0 },
    actualProfit: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    totalUnitsSold: { type: Number, default: 0 },
    // Audit
    createdBy: { type: mongoose.Schema.Types.Mixed, default: 'Admin' },
    approvedBy: { type: mongoose.Schema.Types.Mixed, default: null },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

festivalSchema.virtual('title').get(function () {
  return this.festivalName || this.name || 'Festival Campaign';
});

festivalSchema.virtual('displayDate').get(function () {
  if (this.startDate) {
    return new Date(this.startDate).toISOString().split('T')[0];
  }
  return this.date || '';
});

module.exports = mongoose.model('Festival', festivalSchema, 'festival_campaigns');
