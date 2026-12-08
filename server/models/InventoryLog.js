const mongoose = require('mongoose');

const inventoryLogSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: { type: String, default: '' },
    sku: { type: String, default: '' },
    type: { type: String, required: true }, // Legacy field, keeping for compatibility
    movementType: { 
      type: String, 
      required: true, 
      enum: ['PURCHASE_RECEIPT', 'SALE', 'SALES_RETURN', 'PURCHASE_RETURN', 'TRANSFER_IN', 'TRANSFER_OUT', 'DAMAGE', 'EXPIRY', 'STOCK_ADJUSTMENT'],
      default: 'STOCK_ADJUSTMENT'
    },
    referenceType: { type: String, enum: ['PurchaseOrder', 'Sale', 'GRN', 'Manual', 'Refund'], default: 'Manual' },
    referenceId: { type: mongoose.Schema.Types.ObjectId, default: null },
    quantity: { type: Number, required: true },
    previousStock: { type: Number, default: 0 },
    newStock: { type: Number, default: 0 },
    previousQuantity: { type: Number, default: 0 }, // Alias for previousStock
    reason: { type: String, default: 'Manual Update' },
    performedBy: { type: mongoose.Schema.Types.Mixed, default: 'Admin' },
    updatedBy: { type: String, default: 'Admin' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

module.exports = mongoose.model('InventoryLog', inventoryLogSchema, 'inventory');
