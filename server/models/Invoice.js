const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    saleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale' },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    customerDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
    billingAddress: { type: String, default: '' },
    items: [
      {
        name: String,
        qty: Number,
        rate: Number,
        amount: Number,
      },
    ],
    subTotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    pdfUrl: { type: String, default: '' },
    status: { type: String, default: 'Paid' },
    issuedDate: { type: Date, default: Date.now },
    dueDate: { type: Date, default: Date.now },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

module.exports = mongoose.model('Invoice', invoiceSchema, 'invoices');
