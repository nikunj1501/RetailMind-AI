const ERROR_CATEGORIES = {
  MISSING_API_KEY: 'MISSING_API_KEY',
  INVALID_REQUEST: 'INVALID_REQUEST',
  AUTH_ERROR: 'AUTH_ERROR',
  MODEL_NOT_FOUND: 'MODEL_NOT_FOUND',
  RATE_LIMIT: 'RATE_LIMIT',
  PROVIDER_ERROR: 'PROVIDER_ERROR',
  TIMEOUT: 'TIMEOUT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN: 'UNKNOWN',
};

function extractStatusCode(err) {
  if (!err) return null;
  if (typeof err.status === 'number') return err.status;
  if (typeof err.statusCode === 'number') return err.statusCode;
  if (typeof err.code === 'number') return err.code;
  const msg = String(err.message || '');
  const match = msg.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

function classifyGeminiError(err) {
  const status = extractStatusCode(err);
  const msg = String(err?.message || '').toLowerCase();
  const name = String(err?.name || '').toLowerCase();

  if (name === 'aborterror' || msg.includes('timeout') || msg.includes('aborted')) {
    return {
      category: ERROR_CATEGORIES.TIMEOUT,
      status: 504,
      retryable: true,
      userMessage: 'The AI request took too long. Please retry.',
    };
  }

  if (status === 400) {
    return {
      category: ERROR_CATEGORIES.INVALID_REQUEST,
      status: 400,
      retryable: false,
      userMessage: 'Invalid AI request payload.',
    };
  }

  if (status === 401 || status === 403 || msg.includes('api key') || msg.includes('permission')) {
    return {
      category: ERROR_CATEGORIES.AUTH_ERROR,
      status: status || 401,
      retryable: false,
      userMessage: 'AI service configuration needs attention.',
    };
  }

  if (status === 404 || msg.includes('not found')) {
    return {
      category: ERROR_CATEGORIES.MODEL_NOT_FOUND,
      status: 404,
      retryable: false,
      userMessage: 'Configured AI model is unavailable.',
    };
  }

  if (status === 429 || msg.includes('quota') || msg.includes('rate limit') || msg.includes('resource_exhausted')) {
    return {
      category: ERROR_CATEGORIES.RATE_LIMIT,
      status: 429,
      retryable: true,
      userMessage: 'AI usage limit reached. Please try again later.',
    };
  }

  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return {
      category: ERROR_CATEGORIES.PROVIDER_ERROR,
      status,
      retryable: true,
      userMessage: 'AI service is temporarily unavailable. Please try again.',
    };
  }

  if (
    msg.includes('fetch failed') ||
    msg.includes('enotfound') ||
    msg.includes('econnrefused') ||
    msg.includes('econnreset') ||
    msg.includes('network')
  ) {
    return {
      category: ERROR_CATEGORIES.NETWORK_ERROR,
      status: 503,
      retryable: true,
      userMessage: 'AI service is temporarily unavailable. Please try again.',
    };
  }

  return {
    category: ERROR_CATEGORIES.UNKNOWN,
    status: status || 500,
    retryable: false,
    userMessage: 'AI service is temporarily unavailable. Please try again.',
  };
}

module.exports = {
  ERROR_CATEGORIES,
  classifyGeminiError,
};
