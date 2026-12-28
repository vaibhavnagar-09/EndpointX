const SENSITIVE_HEADER_NAMES = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'x-auth-token',
  'x-access-token',
  'x-csrf-token',
  'api-key',
  'apikey',
]);

const SENSITIVE_QUERY_KEYS = new Set([
  'api_key',
  'apikey',
  'key',
  'token',
  'access_token',
  'auth',
  'secret',
  'password',
  'sig',
  'signature',
]);

const REDACTED_VALUE = '[REDACTED]';

export function isSensitiveHeader(name = '') {
  const lower = String(name).trim().toLowerCase();
  if (SENSITIVE_HEADER_NAMES.has(lower)) return true;
  return (
    lower.includes('token') ||
    lower.includes('secret') ||
    lower.includes('password') ||
    lower.includes('api-key') ||
    lower.includes('apikey')
  );
}

// hide secret header values before saving
export function redactHeadersList(headers = []) {
  if (!Array.isArray(headers)) return [];
  return headers
    .filter((h) => h && typeof h.key === 'string' && h.key.trim().length > 0)
    .map((h) => {
      const sensitive = isSensitiveHeader(h.key);
      return {
        key: h.key.trim(),
        value: sensitive ? REDACTED_VALUE : String(h.value ?? ''),
        redacted: sensitive,
      };
    });
}

// hide secret headers in an object
export function redactHeaderObject(headerObj = {}) {
  const result = {};
  for (const [key, val] of Object.entries(headerObj)) {
    result[key] = isSensitiveHeader(key)
      ? REDACTED_VALUE
      : Array.isArray(val)
      ? val.join(', ')
      : String(val ?? '');
  }
  return result;
}

// hide secret query params
export function redactQueryParamsList(params = []) {
  if (!Array.isArray(params)) return [];
  return params
    .filter((p) => p && typeof p.key === 'string' && p.key.trim().length > 0)
    .map((p) => {
      const keyLower = p.key.trim().toLowerCase();
      const sensitive =
        SENSITIVE_QUERY_KEYS.has(keyLower) ||
        keyLower.includes('token') ||
        keyLower.includes('secret') ||
        keyLower.includes('password');
      return {
        key: p.key.trim(),
        value: sensitive ? REDACTED_VALUE : String(p.value ?? ''),
        redacted: sensitive,
      };
    });
}

// hide secret values inside a url
export function redactUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    for (const [key] of parsed.searchParams.entries()) {
      const lower = key.toLowerCase();
      if (
        SENSITIVE_QUERY_KEYS.has(lower) ||
        lower.includes('token') ||
        lower.includes('secret') ||
        lower.includes('password')
      ) {
        parsed.searchParams.set(key, REDACTED_VALUE);
      }
    }
    return parsed.toString();
  } catch {
    return String(rawUrl || '').slice(0, 2048);
  }
}

// shorten request body before saving to history
export function createBodyPreview(rawBody, maxLength = 2000) {
  if (!rawBody) return '';
  const text = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}... [truncated]`;
}
