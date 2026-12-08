const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, default: '' },
    type: { type: String, enum: ['Category', 'Brand', 'ProductType'], default: 'Category' },
    brands: [{ type: String }],
    productTypes: [{ type: String }],
    description: { type: String, default: '' },
    status: { type: String, default: 'Active' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

module.exports = mongoose.model('Category', categorySchema, 'categories');
