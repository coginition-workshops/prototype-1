/**
 * Rate limiting middleware using express-rate-limit.
 * @module middleware/rateLimiter
 */

const rateLimit = require('express-rate-limit');
const { config } = require('../config/env');

/**
 * General API rate limiter.
 * Uses CONVENTIONS.md env vars for window and max values.
 * @type {import('express').RequestHandler}
 */
const apiLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests, please try again later',
        details: [],
      },
    });
  },
});

/**
 * Stricter rate limiter for auth endpoints (login, register).
 * Limits to 20 requests per 15-minute window.
 * @type {import('express').RequestHandler}
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many authentication attempts, please try again later',
        details: [],
      },
    });
  },
});

module.exports = { apiLimiter, authLimiter };
