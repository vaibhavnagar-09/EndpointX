import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details;

  // bad json body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body contains invalid JSON.';
  }

  // invalid mongodb id
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier format for field "${err.path}".`;
  }

  // mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details[0]?.message || 'Database validation failed.';
  }

  // duplicate value error (like email already used)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    message = `A record with this ${field} already exists.`;
  }

  // token errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Authentication token is invalid. Please log in again.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Your session has expired. Please log in again.';
  }

  // mongodb connection or ssl error
  if (
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoNetworkError' ||
    err.message?.includes('SSL alert number 80') ||
    err.message?.includes('tlsv1 alert internal error')
  ) {
    statusCode = 503;
    code = 'DATABASE_UNAVAILABLE';
    message =
      'Database connection was interrupted (check your network or MongoDB Atlas IP Access List) and try again.';
  }

  // hide internal errors in production
  if (statusCode >= 500 && env.isProduction) {
    message = 'An unexpected server error occurred.';
    details = undefined;
  }

  // log server errors
  if (statusCode >= 500) {
    console.error(`[EndpointX Error] ${code}:`, err.message);
  }

  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  res.status(statusCode).json(payload);
}
