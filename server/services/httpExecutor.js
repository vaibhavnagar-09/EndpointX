import axios from 'axios';
import { performance } from 'perf_hooks';
import { ApiError } from '../utils/ApiError.js';
import { createPinnedAgent, validateOutboundUrl } from './ssrfGuard.js';

const MAX_REDIRECTS = 4;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // max 2 mb
const DEFAULT_TIMEOUT_MS = 10000;

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);

// block headers we should not forward
const FORBIDDEN_REQUEST_HEADERS = new Set([
  'host',
  'content-length',
  'connection',
  'transfer-encoding',
  'upgrade',
  'proxy-connection',
  'keep-alive',
]);

function buildHeadersObject(headerList = []) {
  const headers = {};
  for (const item of headerList) {
    if (!item || item.enabled === false) continue;
    const key = String(item.key || '').trim();
    if (!key) continue;
    if (FORBIDDEN_REQUEST_HEADERS.has(key.toLowerCase())) continue;
    headers[key] = String(item.value ?? '');
  }
  return headers;
}

function appendQueryParams(urlObj, queryParams = []) {
  for (const item of queryParams) {
    if (!item || item.enabled === false) continue;
    const key = String(item.key || '').trim();
    if (!key) continue;
    urlObj.searchParams.append(key, String(item.value ?? ''));
  }
  return urlObj;
}

function parseJsonBody(method, rawBody) {
  if (method === 'GET' || method === 'HEAD') return undefined;
  if (rawBody === undefined || rawBody === null) return undefined;

  if (typeof rawBody === 'object') return rawBody;

  const trimmed = String(rawBody).trim();
  if (!trimmed) return undefined;

  try {
    return JSON.parse(trimmed);
  } catch {
    throw new ApiError(
      400,
      'Request body is not valid JSON. Check commas, quotes, and brackets.',
      'INVALID_JSON_BODY'
    );
  }
}

function normalizeResponseHeaders(headers = {}) {
  const normalized = {};
  for (const [k, v] of Object.entries(headers)) {
    normalized[k] = Array.isArray(v) ? v.join(', ') : String(v ?? '');
  }
  return normalized;
}

// read response stream up to maxBytes so huge apis do not crash the server
function readStreamCapped(stream, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let truncated = false;
    let settled = false;

    const done = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    stream.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (totalBytes + buf.byteLength > maxBytes) {
        const remaining = maxBytes - totalBytes;
        if (remaining > 0) {
          chunks.push(buf.subarray(0, remaining));
          totalBytes += remaining;
        }
        truncated = true;
        stream.destroy();
        done({ buffer: Buffer.concat(chunks), truncated: true, byteLength: totalBytes });
        return;
      }
      chunks.push(buf);
      totalBytes += buf.byteLength;
    });

    stream.on('end', () => {
      done({ buffer: Buffer.concat(chunks), truncated, byteLength: totalBytes });
    });

    stream.on('close', () => {
      if (truncated) {
        done({ buffer: Buffer.concat(chunks), truncated: true, byteLength: totalBytes });
      }
    });

    stream.on('error', (err) => {
      if (truncated) {
        done({ buffer: Buffer.concat(chunks), truncated: true, byteLength: totalBytes });
      } else {
        fail(err);
      }
    });
  });
}

function decodeResponseBody(buffer, contentType = '', truncated = false) {
  const byteLength = buffer.byteLength;
  const text = buffer.toString('utf8');

  // cut-off json cannot be parsed, so return as plain text
  if (truncated) {
    return { body: text, isJson: false, byteLength };
  }

  const lowerType = String(contentType).toLowerCase();

  if (lowerType.includes('application/json') || lowerType.includes('+json')) {
    try {
      return { body: JSON.parse(text), isJson: true, byteLength };
    } catch {
      return { body: text, isJson: false, byteLength };
    }
  }

  // try json parse if it looks like json
  const trimmed = text.trim();
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      return { body: JSON.parse(trimmed), isJson: true, byteLength };
    } catch {
      // fall back to plain text
    }
  }

  return { body: text, isJson: false, byteLength };
}

// send http request safely with url checks, redirect checks, timeout and size limit
export async function executeSafeRequest({
  method = 'GET',
  url,
  headers = [],
  queryParams = [],
  body = undefined,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxBytes = MAX_RESPONSE_BYTES,
}) {
  const upperMethod = String(method).toUpperCase();
  const parsedBody = parseJsonBody(upperMethod, body);
  const requestHeaders = buildHeadersObject(headers);

  if (parsedBody !== undefined && !Object.keys(requestHeaders).some((k) => k.toLowerCase() === 'content-type')) {
    requestHeaders['Content-Type'] = 'application/json';
  }
  if (!Object.keys(requestHeaders).some((k) => k.toLowerCase() === 'user-agent')) {
    requestHeaders['User-Agent'] = 'EndpointX/1.0 (+API Reliability Platform)';
  }

  // check url and add query params
  const { parsedUrl: initialUrl } = await validateOutboundUrl(url);
  appendQueryParams(initialUrl, queryParams);

  let currentUrl = initialUrl.toString();
  let currentMethod = upperMethod;
  let currentBody = parsedBody;
  let redirectCount = 0;

  const startTime = performance.now();

  while (true) {
    const remainingMs = Math.max(1000, timeoutMs - Math.floor(performance.now() - startTime));
    const { parsedUrl, pinnedRecord } = await validateOutboundUrl(currentUrl);
    const agent = createPinnedAgent(parsedUrl.protocol, pinnedRecord);

    try {
      const response = await axios.request({
        method: currentMethod,
        url: parsedUrl.toString(),
        headers: requestHeaders,
        data: currentBody,
        timeout: remainingMs,
        maxRedirects: 0, // handle redirects ourselves so we can re-check the url
        maxBodyLength: 256 * 1024,
        responseType: 'stream', // stream so we can stop reading at 2 mb
        validateStatus: () => true, // keep 4xx and 5xx responses instead of throwing
        httpAgent: parsedUrl.protocol === 'http:' ? agent : undefined,
        httpsAgent: parsedUrl.protocol === 'https:' ? agent : undefined,
      });

      // follow redirect if needed
      if (REDIRECT_STATUS_CODES.has(response.status) && response.headers.location) {
        response.data?.destroy?.();
        if (redirectCount >= MAX_REDIRECTS) {
          throw new ApiError(
            502,
            `Too many redirects (exceeded limit of ${MAX_REDIRECTS}).`,
            'TOO_MANY_REDIRECTS'
          );
        }
        redirectCount += 1;
        const nextUrl = new URL(response.headers.location, parsedUrl.toString());
        currentUrl = nextUrl.toString();

        // switch post to get on 301/302/303 redirect
        if (
          response.status === 303 ||
          ((response.status === 301 || response.status === 302) && currentMethod === 'POST')
        ) {
          currentMethod = 'GET';
          currentBody = undefined;
          for (const key of Object.keys(requestHeaders)) {
            if (key.toLowerCase() === 'content-type') delete requestHeaders[key];
          }
        }
        continue;
      }

      const { buffer, truncated } = await readStreamCapped(response.data, maxBytes);
      const elapsedMs = Math.max(1, Math.round(performance.now() - startTime));

      const responseHeaders = normalizeResponseHeaders(response.headers);
      const { body: decodedBody, isJson, byteLength } = decodeResponseBody(
        buffer,
        responseHeaders['content-type'],
        truncated
      );

      const declaredSize = parseInt(responseHeaders['content-length'], 10);

      return {
        statusCode: response.status,
        statusText: response.statusText || '',
        responseTimeMs: elapsedMs,
        responseSizeBytes: byteLength,
        declaredSizeBytes: Number.isFinite(declaredSize) && declaredSize > byteLength ? declaredSize : null,
        truncated,
        headers: responseHeaders,
        body: decodedBody,
        isJson,
        redirectsFollowed: redirectCount,
        finalUrl: parsedUrl.toString(),
      };
    } catch (err) {
      const elapsedMs = Math.max(1, Math.round(performance.now() - startTime));

      // keep our custom api errors as-is
      if (err instanceof ApiError) {
        err.responseTimeMs = elapsedMs;
        throw err;
      }

      if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
        const timeoutErr = new ApiError(
          504,
          `Target endpoint timed out after ${timeoutMs} ms.`,
          'TIMEOUT'
        );
        timeoutErr.responseTimeMs = elapsedMs;
        throw timeoutErr;
      }

      if (
        err.message?.includes('maxContentLength') ||
        err.code === 'ERR_FR_MAX_BODY_LENGTH_EXCEEDED'
      ) {
        const sizeErr = new ApiError(
          413,
          `Response exceeded maximum allowed size of ${Math.round(maxBytes / 1024 / 1024)} MB.`,
          'TOO_LARGE'
        );
        sizeErr.responseTimeMs = elapsedMs;
        throw sizeErr;
      }

      if (err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN') {
        const dnsErr = new ApiError(
          502,
          'Could not resolve target hostname (DNS error).',
          'DNS_ERROR'
        );
        dnsErr.responseTimeMs = elapsedMs;
        throw dnsErr;
      }

      const connErr = new ApiError(
        502,
        `Connection failed: ${err.code || 'Unable to reach target endpoint.'}`,
        'CONNECTION_ERROR'
      );
      connErr.responseTimeMs = elapsedMs;
      throw connErr;
    } finally {
      agent.destroy();
    }
  }
}
