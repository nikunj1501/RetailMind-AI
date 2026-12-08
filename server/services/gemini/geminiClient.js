const { GoogleGenAI } = require('@google/genai');
const { getGeminiConfig } = require('./geminiConfig');
const { classifyGeminiError, ERROR_CATEGORIES } = require('./geminiErrorHandler');
const {
  resolveModel,
  getCandidateModels,
  markModelUnavailable,
} = require('./geminiModelResolver');

let sharedClient = null;
let sharedApiKey = null;

function getClient() {
  const { apiKey } = getGeminiConfig();
  if (!apiKey) return null;
  if (!sharedClient || sharedApiKey !== apiKey) {
    sharedClient = new GoogleGenAI({ apiKey });
    sharedApiKey = apiKey;
  }
  return sharedClient;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeBackoffMs(attempt) {
  const base = 600 * Math.pow(2, attempt);
  const jitter = Math.floor(Math.random() * 350);
  return base + jitter;
}

function stripJsonFences(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const objMatch = trimmed.match(/\{[\s\S]*\}/);
  return objMatch ? objMatch[0] : trimmed;
}

async function generateText(prompt, options = {}) {
  const cfg = getGeminiConfig();
  const client = getClient();

  if (!client) {
    return {
      ok: false,
      text: null,
      error: {
        category: ERROR_CATEGORIES.MISSING_API_KEY,
        status: 503,
        retryable: false,
        userMessage: 'AI service configuration needs attention.',
      },
    };
  }

  const capability = options.capability || 'text';
  const timeoutMs = Number(options.timeoutMs) || (capability === 'analysis' ? cfg.analysisTimeoutMs : cfg.timeoutMs);
  const maxRetries = options.maxRetries !== undefined ? options.maxRetries : cfg.maxRetries;

  const primaryModel = options.model || (await resolveModel(client, capability));
  const candidates = [
    primaryModel,
    ...getCandidateModels(capability).filter((m) => m !== primaryModel),
  ];

  let lastClassified = null;

  for (const model of candidates) {
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);

      try {
        const genConfig = {
          abortSignal: controller.signal,
        };
        if (options.responseMimeType) genConfig.responseMimeType = options.responseMimeType;
        if (options.temperature !== undefined) genConfig.temperature = options.temperature;
        if (options.maxOutputTokens !== undefined) genConfig.maxOutputTokens = options.maxOutputTokens;

        const response = await client.models.generateContent({
          model,
          contents: prompt,
          config: genConfig,
        });

        clearTimeout(timer);

        const rawText = response?.text || response?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return {
          ok: true,
          text: rawText,
          model,
          usage: response?.usageMetadata || null,
        };
      } catch (err) {
        clearTimeout(timer);
        const classified = classifyGeminiError(err);
        lastClassified = classified;

        // Non-retryable client/auth errors: return immediately without trying other models
        if (
          classified.category === ERROR_CATEGORIES.INVALID_REQUEST ||
          classified.category === ERROR_CATEGORIES.AUTH_ERROR
        ) {
          console.warn(`Gemini ${classified.category} on ${model}: ${classified.userMessage}`);
          return { ok: false, text: null, model, error: classified };
        }

        // 404 Model not found: mark unavailable so we never retry it repeatedly, try next verified model
        if (classified.category === ERROR_CATEGORIES.MODEL_NOT_FOUND) {
          markModelUnavailable(model);
          console.warn(`Gemini model ${model} returned 404; marked unavailable.`);
          break;
        }

        console.warn(
          `Gemini ${classified.category} on ${model} (attempt ${attempt + 1}/${maxRetries + 1}): ${err.message}`
        );

        if (classified.retryable && attempt < maxRetries) {
          await sleep(computeBackoffMs(attempt));
          continue;
        }
        break;
      }
    }

    // Only try next candidate model if the previous model was unavailable (404)
    if (lastClassified?.category !== ERROR_CATEGORIES.MODEL_NOT_FOUND) {
      break;
    }
  }

  return {
    ok: false,
    text: null,
    error: lastClassified || {
      category: ERROR_CATEGORIES.UNKNOWN,
      status: 500,
      retryable: false,
      userMessage: 'AI service is temporarily unavailable. Please try again.',
    },
  };
}

async function generateJson(prompt, options = {}) {
  const result = await generateText(prompt, {
    ...options,
    responseMimeType: 'application/json',
  });

  if (!result.ok || !result.text) {
    return { ...result, data: null };
  }

  try {
    const cleaned = stripJsonFences(result.text);
    const parsed = JSON.parse(cleaned);
    return { ...result, data: parsed };
  } catch (parseErr) {
    console.warn('Gemini JSON parse error:', parseErr.message);
    return {
      ok: false,
      text: result.text,
      data: null,
      model: result.model,
      error: {
        category: ERROR_CATEGORIES.PROVIDER_ERROR,
        status: 502,
        retryable: false,
        userMessage: 'AI service returned an unexpected format. Please retry.',
      },
    };
  }
}

// ─── Domain-Specific RetailMind AI Methods ────────────────────────────────────

async function generateAdCopy(prompt, options = {}) {
  return generateJson(prompt, { capability: 'text', ...options });
}

async function generateMarketingCopy(prompt, options = {}) {
  return generateJson(prompt, { capability: 'text', ...options });
}

async function generateCampaignStrategy(prompt, options = {}) {
  return generateJson(prompt, { capability: 'analysis', ...options });
}

async function generateBusinessInsights(prompt, options = {}) {
  return generateJson(prompt, { capability: 'analysis', ...options });
}

async function generateSalesAnalysis(prompt, options = {}) {
  return generateText(prompt, { capability: 'analysis', ...options });
}

async function generateDemandForecastExplanation(prompt, options = {}) {
  return generateText(prompt, { capability: 'text', ...options });
}

async function generateProductRecommendations(prompt, options = {}) {
  return generateJson(prompt, { capability: 'text', ...options });
}

async function generateImagePrompt(prompt, options = {}) {
  return generateText(prompt, { capability: 'fast', ...options });
}

module.exports = {
  getClient,
  generateText,
  generateJson,
  generateAdCopy,
  generateMarketingCopy,
  generateCampaignStrategy,
  generateBusinessInsights,
  generateSalesAnalysis,
  generateDemandForecastExplanation,
  generateProductRecommendations,
  generateImagePrompt,
};
