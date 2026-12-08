const express = require('express');
const router = express.Router();
const { getInventoryLogs, addInventoryLog } = require('../controllers/inventoryController');
const { protect, authorizeRoles, requirePermission } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin', 'staff'), requirePermission('inventory'));

router.get('/', getInventoryLogs);
router.post('/', addInventoryLog);
router.get('/logs', getInventoryLogs);
router.post('/stock-update', addInventoryLog);

module.exports = router;
