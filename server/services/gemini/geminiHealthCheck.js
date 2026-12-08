const { getGeminiConfig } = require('./geminiConfig');
const { classifyGeminiError, ERROR_CATEGORIES } = require('./geminiErrorHandler');
const { getClient } = require('./geminiClient');
const { normalizeModelId } = require('./geminiModelResolver');

const HEALTH_CACHE_TTL_MS = 60 * 1000;
let lastHealthResult = null;
let lastCheckedMs = 0;

async function checkGeminiHealth({ force = false } = {}) {
  const cfg = getGeminiConfig();
  const now = Date.now();

  if (!force && lastHealthResult && now - lastCheckedMs < HEALTH_CACHE_TTL_MS) {
    return lastHealthResult;
  }

  if (!cfg.isConfigured) {
    lastHealthResult = {
      apiKeyConfigured: false,
      reachable: false,
      modelAvailable: false,
      configuredTextModel: cfg.textModel,
      configuredImageModel: cfg.imageModel,
      lastCheckSucceeded: false,
      lastCheckedAt: new Date(now).toISOString(),
      errorCategory: ERROR_CATEGORIES.MISSING_API_KEY,
      message: 'AI service configuration needs attention.',
    };
    lastCheckedMs = now;
    return lastHealthResult;
  }

  const client = getClient();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('Health check timed out')), 10000);

  try {
    const modelInfo = await client.models.get({
      model: cfg.textModel,
      config: { abortSignal: controller.signal },
    });
    clearTimeout(timer);

    const resolvedName = normalizeModelId(modelInfo?.name || cfg.textModel);
    lastHealthResult = {
      apiKeyConfigured: true,
      reachable: true,
      modelAvailable: Boolean(resolvedName),
      configuredTextModel: cfg.textModel,
      configuredImageModel: cfg.imageModel,
      resolvedTextModel: resolvedName,
      lastCheckSucceeded: true,
      lastCheckedAt: new Date(now).toISOString(),
      errorCategory: null,
      message: 'Gemini API is reachable and configured model is available.',
    };
  } catch (err) {
    clearTimeout(timer);
    const classified = classifyGeminiError(err);
    lastHealthResult = {
      apiKeyConfigured: true,
      reachable: classified.category !== ERROR_CATEGORIES.NETWORK_ERROR && classified.category !== ERROR_CATEGORIES.TIMEOUT,
      modelAvailable: false,
      configuredTextModel: cfg.textModel,
      configuredImageModel: cfg.imageModel,
      lastCheckSucceeded: false,
      lastCheckedAt: new Date(now).toISOString(),
      errorCategory: classified.category,
      message: classified.userMessage,
    };
  }

  lastCheckedMs = now;
  return lastHealthResult;
}

module.exports = {
  checkGeminiHealth,
};
