const express = require('express');
const router = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getFestivals,
  createFestival,
  updateFestival,
  deleteFestival,
  updateFestivalStatus,
  generateAIStrategy,
  checkInventoryReadiness,
  createProcurementRequests,
  getCampaignPerformance,
} = require('../controllers/festivalController');

router.use(protect, authorizeRoles('admin'));

router.get('/', getFestivals);
router.post('/', createFestival);
router.put('/:id', updateFestival);
router.delete('/:id', deleteFestival);

// Lifecycle and connected retail operations
router.put('/:id/status', updateFestivalStatus);
router.post('/:id/ai-strategy', generateAIStrategy);
router.get('/:id/inventory-check', checkInventoryReadiness);
router.post('/:id/procurement', createProcurementRequests);
router.get('/:id/performance', getCampaignPerformance);

module.exports = router;
