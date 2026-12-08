const express = require('express');
const router = express.Router();
const { 
  getPurchases, 
  createPurchase, 
  updatePurchaseStatus,
  acknowledgePurchase,
  dispatchPurchase,
  generateAutoRestockPOs,
  getSupplyChainMetrics,
} = require('../controllers/purchaseController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', authorizeRoles('admin', 'staff', 'supplier'), getPurchases);
router.get('/metrics', authorizeRoles('admin', 'staff'), getSupplyChainMetrics);
router.post('/auto-restock', authorizeRoles('admin'), generateAutoRestockPOs);
router.post('/', authorizeRoles('admin'), createPurchase);
router.put('/:id/status', authorizeRoles('admin'), updatePurchaseStatus);
router.put('/:id/acknowledge', authorizeRoles('admin', 'supplier'), acknowledgePurchase);
router.put('/:id/dispatch', authorizeRoles('admin', 'supplier'), dispatchPurchase);
router.put('/:id/receive', authorizeRoles('admin'), (req, res, next) => {
  req.body.status = 'Received';
  updatePurchaseStatus(req, res, next);
});

module.exports = router;
