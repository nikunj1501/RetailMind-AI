const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    shopName: { type: String, default: 'RetailMind Flagship Store' },
    tagline: { type: String, default: 'Smart Retail Driven by Artificial Intelligence' },
    gstNumber: { type: String, default: '27ABCDE1234F1Z9' },
    email: { type: String, default: 'contact@retailmind.ai' },
    phone: { type: String, default: '+91 80000 99999' },
    address: { type: mongoose.Schema.Types.Mixed, default: '' },
    currency: { type: String, default: 'INR (₹)' },
    taxRateDefault: { type: Number, default: 18 },
    theme: { type: String, default: 'dark' },
    lowStockThresholdGlobal: { type: Number, default: 10 },
    aiSettings: {
      enabled: { type: Boolean, default: true },
      model: { type: String, default: 'gemini-2.5-flash' },
      autoGenerateCaptions: { type: Boolean, default: true },
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

module.exports = mongoose.model('Settings', settingsSchema, 'settings');
