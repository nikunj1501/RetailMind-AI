const express = require('express');
const router = express.Router();
const { createSale, getSales, getSaleById } = require('../controllers/saleController');
const { protect, authorizeRoles, requirePermission } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin', 'staff'), requirePermission('billing'));

router.post('/', createSale);
router.get('/', getSales);
router.get('/:id', getSaleById);

module.exports = router;