'use strict';
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

function buildLimiter({ windowMs, max, code }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code,
          message: 'Too many requests. Please wait a moment and try again.',
        },
      });
    },
  });
}

const loginRateLimit = buildLimiter({
  windowMs: env.loginRateLimitWindowMs,
  max: env.loginRateLimitMax,
  code: 'LOGIN_RATE_LIMITED',
});

const reviewRateLimit = buildLimiter({
  windowMs: env.reviewRateLimitWindowMs,
  max: env.reviewRateLimitMax,
  code: 'REVIEW_RATE_LIMITED',
});

module.exports = {loginRateLimit, reviewRateLimit};