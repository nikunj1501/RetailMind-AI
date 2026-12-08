const mongoose = require('mongoose');

const productSupplierSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierPrice: { type: Number, required: true },
    minimumOrderQuantity: { type: Number, default: 1 },
    leadTimeDays: { type: Number, default: 3 },
    supplierSKU: { type: String, default: '' },
    supplierRating: { type: Number, default: 0 },
    isPreferred: { type: Boolean, default: false },
    lastPurchasePrice: { type: Number, default: 0 },
    lastPurchaseDate: { type: Date, default: null },
  },
  { timestamps: true }
);

// Ensure a supplier can only be mapped to a product once
productSupplierSchema.index({ productId: 1, supplierId: 1 }, { unique: true });

module.exports = mongoose.model('ProductSupplier', productSupplierSchema, 'product_suppliers');
