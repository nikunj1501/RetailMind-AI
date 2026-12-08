const VERIFIED_TEXT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite-preview',
  'gemini-flash-latest',
];

const VERIFIED_IMAGE_MODELS = [
  'gemini-3-pro-image-preview',
  'gemini-2.5-flash-image',
];

function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const textModel = (process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite').trim();
  const fastModel = (process.env.GEMINI_FAST_MODEL || 'gemini-3.5-flash-lite').trim();
  const imageModel = (process.env.GEMINI_IMAGE_MODEL || 'gemini-3-pro-image-preview').trim();
  const timeoutMs = Math.max(10000, Number(process.env.GEMINI_TIMEOUT_MS) || 60000);
  const analysisTimeoutMs = Math.max(timeoutMs, Number(process.env.GEMINI_ANALYSIS_TIMEOUT_MS) || 90000);
  const maxRetries = Math.max(0, Math.min(4, Number(process.env.GEMINI_MAX_RETRIES ?? 2)));

  return {
    apiKey,
    isConfigured: Boolean(apiKey),
    textModel,
    fastModel,
    imageModel,
    timeoutMs,
    analysisTimeoutMs,
    maxRetries,
    verifiedTextModels: VERIFIED_TEXT_MODELS,
    verifiedImageModels: VERIFIED_IMAGE_MODELS,
  };
}

module.exports = {
  getGeminiConfig,
  VERIFIED_TEXT_MODELS,
  VERIFIED_IMAGE_MODELS,
};
