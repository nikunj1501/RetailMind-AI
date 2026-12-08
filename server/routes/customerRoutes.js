const express = require('express');
const router = express.Router();
const { getCustomers, getCustomerById, getCustomerHistory, createCustomer, updateCustomer, deleteCustomer } = require('../controllers/customerController');
const { protect, authorizeRoles, requirePermission } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin', 'staff'));

router.get('/', getCustomers);
router.get('/:id/history', requirePermission('customers'), getCustomerHistory);
router.get('/:id', requirePermission('customers'), getCustomerById);
router.post('/', requirePermission('customers'), createCustomer);
router.put('/:id', requirePermission('customers'), updateCustomer);
router.delete('/:id', requirePermission('customers'), deleteCustomer);

module.exports = router;
