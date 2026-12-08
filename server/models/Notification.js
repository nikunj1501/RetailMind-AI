const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    type: { type: String, default: 'info' }, // LOW_STOCK, NEW_ORDER, PURCHASE_REMINDER, System, Low Stock, etc.
    title: { type: String, required: true },
    message: { type: String, required: true },
    severity: { type: String, default: 'info' }, // high, medium, info
    isRead: { type: Boolean, default: false },
    relatedEntityId: { type: mongoose.Schema.Types.Mixed, default: null },
    link: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

module.exports = mongoose.model('Notification', notificationSchema, 'notifications');
