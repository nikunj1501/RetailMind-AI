const express = require('express');
const router = express.Router();
const { 
  getSuppliers, 
  getSupplierDetail,
  createSupplier, 
  updateSupplier, 
  deleteSupplier,
  createSupplierPortalAccount,
} = require('../controllers/supplierController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', authorizeRoles('admin', 'staff', 'supplier'), getSuppliers);
router.get('/:id', authorizeRoles('admin', 'staff', 'supplier'), getSupplierDetail);
router.post('/', authorizeRoles('admin'), createSupplier);
router.post('/:id/create-portal-account', authorizeRoles('admin'), createSupplierPortalAccount);
router.put('/:id', authorizeRoles('admin'), updateSupplier);
router.delete('/:id', authorizeRoles('admin'), deleteSupplier);

module.exports = router;
