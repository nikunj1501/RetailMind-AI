const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/dashboardController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin', 'staff'));

router.get('/', getDashboardStats);
router.get('/stats', getDashboardStats);

module.exports = router;
