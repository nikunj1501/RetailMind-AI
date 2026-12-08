const express = require('express');
const router = express.Router();
const { protect, authorizeRoles, requirePermission } = require('../middleware/authMiddleware');
const {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
} = require('../controllers/productController');

router.use(protect);

router.get('/', getProducts);
router.post('/', authorizeRoles('admin', 'staff'), requirePermission('products'), createProduct);
router.post('/:id/image', authorizeRoles('admin', 'staff'), requirePermission('products'), uploadProductImage);
router.put('/:id', authorizeRoles('admin', 'staff'), requirePermission('products'), updateProduct);
router.delete('/:id', authorizeRoles('admin', 'staff'), requirePermission('products'), deleteProduct);

module.exports = router;
