const mongoose = require('mongoose');
const { formatIndianPhone } = require('../utils/phoneUtils');

const saleSchema = new mongoose.Schema(
  {
    orderNumber: { type: String },
    billNumber: { type: String },
    customerId: { type: mongoose.Schema.Types.Mixed, ref: 'Customer', default: null },
    customer: { type: mongoose.Schema.Types.Mixed, ref: 'Customer', default: null },
    customerName: { type: String, default: 'Walk-in Customer' },
    customerPhone: { type: String, default: '' },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        productName: String,
        name: String,
        quantity: { type: Number, required: true },
        price: { type: Number, default: 0 },
        discount: { type: Number, default: 0 },
        subtotal: { type: Number, default: 0 },
      },
    ],
    subTotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discountTotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    paymentMethod: { type: String, default: 'UPI' }, // 'UPI', 'Cash', 'Card', 'Credit'
    paymentMode: { type: String, default: 'UPI' },
    paymentStatus: { type: String, default: 'Completed' }, // 'Completed', 'Paid', 'Pending'
    salesPersonId: { type: mongoose.Schema.Types.Mixed, default: 'Staff' },
    createdBy: { type: String, default: 'Staff' },
    // Campaign attribution
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', default: null },
    promotionId: { type: String, default: '' },
    couponCode: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

saleSchema.virtual('invoiceNo').get(function () {
  return this.orderNumber || this.billNumber || 'INV-000000';
});

saleSchema.virtual('finalTotal').get(function () {
  return this.grandTotal || this.totalAmount || 0;
});

saleSchema.virtual('payMode').get(function () {
  return this.paymentMethod || this.paymentMode || 'UPI';
});

saleSchema.pre('validate', function () {
  if (this.customerPhone) {
    this.customerPhone = formatIndianPhone(this.customerPhone);
  }
});

saleSchema.pre('save', function () {
  if (this.customerPhone) {
    this.customerPhone = formatIndianPhone(this.customerPhone);
  }
});

module.exports = mongoose.model('Sale', saleSchema, 'sales');
