const mongoose = require('mongoose');
const { formatIndianPhone } = require('../utils/phoneUtils');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    loyaltyPoints: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    membership: { type: String, enum: ['Standard', 'Silver', 'Gold', 'Platinum'], default: 'Standard' },
    preferredCategories: [{ type: String }],
    lastPurchaseDate: { type: Date, default: null },
    address: { type: mongoose.Schema.Types.Mixed, default: '' }, // Object {city, state, pincode} or String
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

customerSchema.pre('validate', function () {
  if (this.phone) {
    this.phone = formatIndianPhone(this.phone);
  }
});

customerSchema.pre('save', function () {
  if (this.phone) {
    this.phone = formatIndianPhone(this.phone);
  }
});

module.exports = mongoose.model('Customer', customerSchema, 'customers');
