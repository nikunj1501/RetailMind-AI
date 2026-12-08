const mongoose = require('mongoose');

const purchaseRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true },
    requestedBy: { type: mongoose.Schema.Types.Mixed, default: 'System/AI' },
    department: { type: String, default: 'Procurement' },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        productName: { type: String, required: true },
        requestedQuantity: { type: Number, required: true, min: 1 },
        recommendedSupplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
        reason: { type: String, default: '' },
      }
    ],
    priority: { type: String, enum: ['Low', 'Normal', 'High', 'Urgent'], default: 'Normal' },
    status: {
      type: String,
      enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CONVERTED_TO_PO', 'CANCELLED'],
      default: 'DRAFT'
    },
    approvedBy: { type: mongoose.Schema.Types.Mixed, default: null },
    approvedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PurchaseRequest', purchaseRequestSchema, 'purchase_requests');
