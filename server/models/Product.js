const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String },
    title: { type: String },
    sku: { type: String, required: true },
    category: { type: String, default: 'General' },
    categoryName: { type: String, default: 'General' },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    brand: { type: String, default: 'Generic' },
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', default: null },
    productType: { type: String, default: 'Standard' },
    barcode: { type: String, default: '' },
    unit: { type: String, default: 'pcs' },
    price: { type: Number, default: 0 },
    mrp: { type: Number, default: 0 },
    sellingPrice: { type: Number, default: 0 },
    costPrice: { type: Number, default: 0 },
    taxRate: { type: Number, default: 18 },
    stockQuantity: { type: Number, default: 0 },
    currentStock: { type: Number, default: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    minStockAlertThreshold: { type: Number, default: 10 },
    reorderLevel: { type: Number, default: 10 },
    safetyStock: { type: Number, default: 5 },
    reorderQuantity: { type: Number, default: 20 },
    leadTimeDays: { type: Number, default: 3 },
    primarySupplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    preferredSupplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    primarySupplierName: { type: String, default: '' },
    supplierSku: { type: String, default: '' },
    supplierCostPrice: { type: Number, default: 0 },
    imageUrl: { type: String, default: '' },
    images: [{ type: String }],
    description: { type: String, default: '' },
    aiGeneratedDescription: { type: String, default: '' },
    aiMarketingCaptions: [{ type: String }],
    status: { type: String, default: 'Active' },
    hasExpiry: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Virtual getters to unify field names seamlessly
productSchema.virtual('displayName').get(function () {
  return this.title || this.name || 'Unnamed Product';
});

productSchema.virtual('finalPrice').get(function () {
  return this.sellingPrice || this.price || 0;
});

productSchema.virtual('totalStock').get(function () {
  return this.currentStock !== undefined && this.currentStock !== null ? this.currentStock : (this.stockQuantity || 0);
});

productSchema.virtual('alertThreshold').get(function () {
  return this.minStockAlertThreshold !== undefined && this.minStockAlertThreshold !== null ? this.minStockAlertThreshold : (this.lowStockThreshold || 10);
});

productSchema.virtual('mainImage').get(function () {
  return (this.images && this.images.length > 0) ? this.images[0] : (this.imageUrl || '');
});

module.exports = mongoose.model('Product', productSchema, 'products');