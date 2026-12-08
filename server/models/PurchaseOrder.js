const mongoose = require('mongoose');

const purchaseOrderSchema = new mongoose.Schema(
  {
    purchaseOrderNumber: { type: String },
    poNumber: { type: String },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' }, // Legacy alias
    supplierName: { type: String, required: true },
    purchaseRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseRequest', default: null },
    warehouseId: { type: String, default: 'MAIN_WH' },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        productName: String,
        name: String,
        quantity: { type: Number, required: true },
        orderedQuantity: { type: Number, default: 0 }, // Alias for quantity
        receivedQuantity: { type: Number, default: 0 },
        damagedQuantity: { type: Number, default: 0 },
        unitCost: { type: Number, default: 0 },
        tax: { type: Number, default: 0 },
        discount: { type: Number, default: 0 },
        costPrice: { type: Number, default: 0 },
        totalCost: { type: Number, default: 0 },
      },
    ],
    totalAmount: { type: Number, default: 0 },
    totalCost: { type: Number, default: 0 }, // Alias for backward compatibility
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    shippingCost: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: ['Paid', 'Pending', 'Partial'], default: 'Pending' },
    status: { 
      type: String, 
      enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SENT_TO_SUPPLIER', 'ACKNOWLEDGED', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CLOSED', 'REJECTED', 'CANCELLED', 'Draft', 'Ordered', 'Acknowledged', 'In Transit', 'Dispatched', 'Received', 'Cancelled'], // Kept legacy statuses for DB compat
      default: 'DRAFT' 
    },
    priority: { type: String, enum: ['Normal', 'High', 'Urgent'], default: 'Normal' },
    expectedDeliveryDate: { type: Date, default: null },
    dispatchDate: { type: Date, default: null },
    receivedDate: { type: Date, default: null },
    trackingNumber: { type: String, default: '' },
    carrierName: { type: String, default: '' },
    supplierNotes: { type: String, default: '' },
    supplierInvoiceNumber: { type: String, default: '' },
    paymentDueDate: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.Mixed, default: 'Admin' },
    approvedBy: { type: mongoose.Schema.Types.Mixed, default: null },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

purchaseOrderSchema.virtual('orderRef').get(function () {
  return this.purchaseOrderNumber || this.poNumber || 'PO-UNKNOWN';
});

purchaseOrderSchema.virtual('grandTotalCost').get(function () {
  return this.totalAmount || this.totalCost || 0;
});

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema, 'purchases');
