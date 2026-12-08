const mongoose = require('mongoose');
const { formatIndianPhone } = require('../utils/phoneUtils');

const supplierSchema = new mongoose.Schema(
  {
    companyName: { type: String },
    name: { type: String },
    contactPerson: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, required: true },
    gstin: { type: String, default: '' },
    taxId: { type: String, default: '' },
    address: { type: mongoose.Schema.Types.Mixed, default: '' }, // Object {street, city, state, pincode} or String
    categoriesSupplied: [{ type: String }],
    totalPurchasesAmount: { type: Number, default: 0 },
    totalPaidAmount: { type: Number, default: 0 },
    outstandingBalance: { type: Number, default: 0 },
    totalPurchaseOrders: { type: Number, default: 0 },
    pendingPurchaseOrders: { type: Number, default: 0 },
    completedPurchaseOrders: { type: Number, default: 0 },
    leadTimeDays: { type: Number, default: 3 },
    averageLeadTime: { type: Number, default: 3 },
    rating: { type: Number, default: 4.8 },
    onTimeDeliveryRate: { type: Number, default: 96 },
    fulfillmentRate: { type: Number, default: 98 },
    returnRejectionRate: { type: Number, default: 0 },
    aiSupplierScore: { type: Number, default: 85 },
    paymentTerms: { type: String, default: 'Net 30' },
    bankDetails: {
      bankName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifsc: { type: String, default: '' },
      upiId: { type: String, default: '' },
    },
    minimumOrderValue: { type: Number, default: 1000 },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, default: 'Active' },
    notes: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

supplierSchema.virtual('displayName').get(function () {
  return this.companyName || this.name || 'Unnamed Supplier';
});

supplierSchema.virtual('taxNumber').get(function () {
  return this.gstin || this.taxId || 'N/A';
});

supplierSchema.pre('validate', function () {
  if (this.phone) {
    this.phone = formatIndianPhone(this.phone);
  }
});

supplierSchema.pre('save', function () {
  if (this.phone) {
    this.phone = formatIndianPhone(this.phone);
  }
});

module.exports = mongoose.model('Supplier', supplierSchema, 'suppliers');
