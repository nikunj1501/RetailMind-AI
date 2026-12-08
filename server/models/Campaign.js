const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema(
  {
    campaignId: { type: String, unique: true },
    campaignName: { type: String, required: true },
    campaignType: {
      type: String,
      enum: ['PRODUCT_PROMO', 'FESTIVAL', 'CLEARANCE', 'SEASONAL', 'FLASH_SALE', 'BUNDLE'],
      default: 'PRODUCT_PROMO'
    },
    festivalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Festival', default: null },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    description: { type: String, default: '' },
    targetCustomerGroups: [{ type: String }], // e.g. ['Gold', 'Platinum', 'Electronics Buyers']
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    categoryIds: [{ type: String }], // category names or IDs
    offers: {
      discountType: { type: String, enum: ['PERCENTAGE', 'FLAT', 'BOGO', 'BUNDLE'], default: 'PERCENTAGE' },
      discountValue: { type: Number, default: 0 },
      minimumPurchase: { type: Number, default: 0 },
      couponCode: { type: String, default: '' },
      maxUsageCount: { type: Number, default: 0 }, // 0 = unlimited
    },
    budget: { type: Number, default: 0 },
    channels: [{ type: String }], // ['whatsapp', 'sms', 'email', 'in_store', 'social_media']
    aiStrategy: { type: String, default: '' },
    aiGeneratedContent: {
      campaignTitle: { type: String, default: '' },
      whatsappMessage: { type: String, default: '' },
      smsMessage: { type: String, default: '' },
      emailSubject: { type: String, default: '' },
      emailBody: { type: String, default: '' },
      bannerText: { type: String, default: '' },
      shortCaption: { type: String, default: '' },
      longCaption: { type: String, default: '' },
      callToAction: { type: String, default: '' },
      targetSegmentDescription: { type: String, default: '' },
    },
    status: {
      type: String,
      enum: ['DRAFT', 'AI_PLANNING', 'PENDING_APPROVAL', 'APPROVED', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'ANALYSED', 'CANCELLED'],
      default: 'DRAFT'
    },
    // Performance metrics (populated after campaign runs)
    expectedRevenue: { type: Number, default: 0 },
    actualRevenue: { type: Number, default: 0 },
    actualProfit: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    totalUnitsSold: { type: Number, default: 0 },
    newCustomersAcquired: { type: Number, default: 0 },
    // Attribution
    sourceInsightId: { type: mongoose.Schema.Types.ObjectId, ref: 'AiInsight', default: null },
    // Audit
    createdBy: { type: mongoose.Schema.Types.Mixed, default: 'Admin' },
    approvedBy: { type: mongoose.Schema.Types.Mixed, default: null },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

campaignSchema.virtual('isActive').get(function () {
  return this.status === 'ACTIVE';
});

campaignSchema.virtual('displayStatus').get(function () {
  return this.status.replace(/_/g, ' ');
});

module.exports = mongoose.model('Campaign', campaignSchema, 'campaigns');
