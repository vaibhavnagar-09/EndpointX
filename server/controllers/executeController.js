import { RequestHistory } from '../models/RequestHistory.js';
import { executeSafeRequest } from '../services/httpExecutor.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createBodyPreview,
  redactHeaderObject,
  redactHeadersList,
  redactQueryParamsList,
  redactUrl,
} from '../utils/redact.js';

// run the user request from backend and save history
export const executeRequest = asyncHandler(async (req, res) => {
  const {
    method,
    url,
    headers = [],
    queryParams = [],
    body,
    savedRequestId = null,
    timeoutMs = 10000,
  } = req.body;

  const sanitizedHeaders = redactHeadersList(headers.filter((h) => h.enabled !== false));
  const sanitizedParams = redactQueryParamsList(queryParams.filter((p) => p.enabled !== false));
  const sanitizedUrl = redactUrl(url);
  const bodyPreview =
    method === 'GET' ? '' : createBodyPreview(body, 2000);

  try {
    const result = await executeSafeRequest({
      method,
      url,
      headers,
      queryParams,
      body,
      timeoutMs,
    });

    const isSuccess = result.statusCode >= 200 && result.statusCode < 400;

    // save only basic info, do not save full response body
    const historyEntry = await RequestHistory.create({
      userId: req.user.id,
      savedRequestId: savedRequestId || null,
      method,
      url: sanitizedUrl,
      requestHeaders: sanitizedHeaders,
      queryParams: sanitizedParams,
      requestBodyPreview: bodyPreview,
      statusCode: result.statusCode,
      responseTimeMs: result.responseTimeMs,
      responseSizeBytes: result.responseSizeBytes,
      success: isSuccess,
      errorType: isSuccess ? null : 'HTTP_ERROR',
      errorMessage: isSuccess ? null : `HTTP ${result.statusCode} ${result.statusText}`.trim(),
      executedAt: new Date(),
    });

    // hide sensitive response headers before sending back
    const safeResponseHeaders = redactHeaderObject(result.headers);

    res.status(200).json({
      success: true,
      data: {
        response: {
          ...result,
          headers: safeResponseHeaders,
        },
        historyId: historyEntry._id.toString(),
      },
    });
  } catch (err) {
    // save failed attempts too unless the json itself was invalid
    if (err.code !== 'INVALID_JSON_BODY') {
      await RequestHistory.create({
        userId: req.user.id,
        savedRequestId: savedRequestId || null,
        method,
        url: sanitizedUrl,
        requestHeaders: sanitizedHeaders,
        queryParams: sanitizedParams,
        requestBodyPreview: bodyPreview,
        statusCode: null,
        responseTimeMs: err.responseTimeMs || 0,
        responseSizeBytes: 0,
        success: false,
        errorType: err.code || 'EXECUTION_ERROR',
        errorMessage: err.message,
        executedAt: new Date(),
      }).catch(() => {});
    }
    throw err;
  }
});
