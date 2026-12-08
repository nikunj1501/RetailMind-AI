const mongoose = require('mongoose');

const grnSchema = new mongoose.Schema(
  {
    grnNumber: { type: String, required: true, unique: true },
    poId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    warehouseId: { type: String, default: 'MAIN_WH' },
    receivedBy: { type: mongoose.Schema.Types.Mixed, default: 'Warehouse Staff' },
    receivedDate: { type: Date, default: Date.now },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        productName: { type: String, required: true },
        orderedQuantity: { type: Number, required: true },
        receivedQuantity: { type: Number, required: true },
        acceptedQuantity: { type: Number, required: true },
        damagedQuantity: { type: Number, default: 0 },
        rejectedQuantity: { type: Number, default: 0 },
        batchNumber: { type: String, default: '' },
        expiryDate: { type: Date, default: null },
      }
    ],
    inspectionStatus: {
      type: String,
      enum: ['PENDING', 'INSPECTED', 'REJECTED'],
      default: 'PENDING'
    },
    status: {
      type: String,
      enum: ['DRAFT', 'APPROVED', 'CANCELLED'],
      default: 'DRAFT'
    },
    approvedBy: { type: mongoose.Schema.Types.Mixed, default: null },
    approvedAt: { type: Date, default: null },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('GRN', grnSchema, 'grns');
