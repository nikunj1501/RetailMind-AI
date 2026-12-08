const express = require('express');
const router = express.Router();
const { getAnalytics, getProductPerformance } = require('../controllers/analyticsController');
const { protect, authorizeRoles, requirePermission } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin', 'staff'), requirePermission('analytics'));

router.get('/', getAnalytics);
router.get('/product-performance', getProductPerformance);

module.exports = router;
