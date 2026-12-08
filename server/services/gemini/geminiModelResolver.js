const { getGeminiConfig } = require('./geminiConfig');

const CACHE_TTL_MS = 10 * 60 * 1000;
let cachedModels = null;
let cacheTimestamp = 0;
const unavailableModels = new Set();

function normalizeModelId(name) {
  return String(name || '').replace(/^models\//, '').trim();
}

function markModelUnavailable(modelId) {
  if (modelId) {
    unavailableModels.add(normalizeModelId(modelId));
  }
}

function resetModelCache() {
  cachedModels = null;
  cacheTimestamp = 0;
  unavailableModels.clear();
}

async function fetchAvailableModelIds(aiClient, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedModels && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedModels;
  }

  const pager = await aiClient.models.list({ config: { pageSize: 50 } });
  const ids = new Set();
  for await (const m of pager) {
    if (m?.name) {
      ids.add(normalizeModelId(m.name));
    }
  }
  cachedModels = ids;
  cacheTimestamp = now;
  return ids;
}

function getCandidateModels(capability = 'text') {
  const cfg = getGeminiConfig();
  if (capability === 'image') {
    return [cfg.imageModel, ...cfg.verifiedImageModels].filter(
      (m, i, arr) => m && arr.indexOf(m) === i && !unavailableModels.has(normalizeModelId(m))
    );
  }
  const preferred = capability === 'fast' ? cfg.fastModel : cfg.textModel;
  return [preferred, ...cfg.verifiedTextModels].filter(
    (m, i, arr) => m && arr.indexOf(m) === i && !unavailableModels.has(normalizeModelId(m))
  );
}

async function resolveModel(aiClient, capability = 'text') {
  const candidates = getCandidateModels(capability);
  if (candidates.length === 0) {
    return capability === 'image' ? 'gemini-2.5-flash-image' : 'gemini-2.5-flash';
  }

  if (!aiClient) return candidates[0];

  try {
    const available = await fetchAvailableModelIds(aiClient);
    const match = candidates.find((c) => available.has(normalizeModelId(c)));
    if (match) return match;
  } catch {
    // If models.list is transiently unreachable, return primary configured candidate
  }

  return candidates[0];
}

module.exports = {
  normalizeModelId,
  markModelUnavailable,
  resetModelCache,
  fetchAvailableModelIds,
  getCandidateModels,
  resolveModel,
};
