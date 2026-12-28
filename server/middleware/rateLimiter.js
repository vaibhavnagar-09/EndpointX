import rateLimit from 'express-rate-limit';

function makeRateLimitHandler(message) {
  return (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message,
      },
    });
  };
}

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: makeRateLimitHandler('Too many requests. Please slow down and try again shortly.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: makeRateLimitHandler(
    'Too many authentication attempts. Please wait 15 minutes before trying again.'
  ),
});

export const executeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: makeRateLimitHandler(
    'Request execution rate limit reached (30 requests/minute). Please wait before sending more.'
  ),
});
