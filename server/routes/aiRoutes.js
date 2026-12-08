const express = require('express');
const router = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  generateCaption,
  generateAdvertisement,
  getBusinessInsights,
  getAIHistory,
  autoReplenish,
  getInsights,
  getInsightById,
  getInsightsByCategory,
  generateInsights,
  updateInsightStatus,
  executeInsightAction,
  retrainModels,
  getPredictions,
  getSalesForecast,
  getProductDemandForecast,
  getCampaignForecast,
  getCustomerSegments,
  getSupplierAnalysis,
  getProductAssociations,
  getAnomalies,
  getAIHealth,
  getEvaluation,
  getModels,
  generateCampaignContent,
} = require('../controllers/aiController');

router.use(protect, authorizeRoles('admin'));

// ─── 1. AI Insights Core Endpoints ─────────────────────────────────────────────
router.get('/insights', getInsights);
router.get('/insights/category/:category', getInsightsByCategory);
router.get('/insights/:id', getInsightById);
router.post('/insights/generate', generateInsights);
router.post('/analyze', generateInsights); // Alias per section 28
router.put('/insights/:id/status', updateInsightStatus);
router.post('/insights/:id/action', executeInsightAction);

// ─── 2. ML Training, Registry & Health ────────────────────────────────────────
router.post('/retrain', retrainModels);
router.get('/models', getModels);
router.get('/health', getAIHealth);
router.get('/evaluation', getEvaluation);

// ─── 3. Predictions & Forecasts ───────────────────────────────────────────────
router.get('/predictions', getPredictions);
router.get('/forecasts', getSalesForecast);
router.get('/forecasts/sales', getSalesForecast);
router.get('/products/:productId/forecast', getProductDemandForecast);
router.get('/forecasts/demand', getProductDemandForecast);
router.get('/campaigns/:campaignId/forecast', getCampaignForecast);
router.get('/forecasts/campaign', getCampaignForecast);

// ─── 4. Data Mining & Intelligence ────────────────────────────────────────────
router.get('/customers/segments', getCustomerSegments);
router.get('/associations', getProductAssociations);
router.get('/anomalies', getAnomalies);
router.get('/suppliers/analysis', getSupplierAnalysis);

// ─── 5. Marketing, Content & Legacy Endpoints ─────────────────────────────────
router.post('/generate-campaign-content', generateCampaignContent);
router.post('/generate-advertisement', generateAdvertisement);
router.post('/generate-caption', generateCaption);
router.post('/marketing-assistant', generateCaption);
router.get('/business-insights', getBusinessInsights);
router.post('/business-insights', getBusinessInsights);
router.post('/auto-replenish', autoReplenish);
router.get('/history', getAIHistory);

module.exports = router;