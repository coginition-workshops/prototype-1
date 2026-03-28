/**
 * Security middleware: helmet, CORS, HTTPS redirect, CSRF protection.
 * @module middleware/security
 */

const helmet = require('helmet');
const cors = require('cors');
const { config } = require('../config/env');

/**
 * Returns configured helmet middleware for security headers.
 * @returns {import('express').RequestHandler}
 */
function securityHeaders() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", config.corsOrigin],
      },
    },
    crossOriginEmbedderPolicy: false,
  });
}

/**
 * Returns configured CORS middleware.
 * In production, only allows the configured origin.
 * In development, allows localhost origins.
 * @returns {import('express').RequestHandler}
 */
function corsMiddleware() {
  const allowedOrigins = config.nodeEnv === 'production'
    ? [config.corsOrigin]
    : [config.corsOrigin, 'http://localhost:8080', 'http://localhost:3000'];

  return cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., server-to-server, curl)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-Id', 'X-CSRF-Token'],
    exposedHeaders: ['X-Correlation-Id'],
  });
}

/**
 * HTTPS redirect middleware for production.
 * Checks x-forwarded-proto header (common behind load balancers/proxies).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function httpsRedirect(req, res, next) {
  if (config.nodeEnv === 'production' && req.headers['x-forwarded-proto'] !== 'https') {
    return res.redirect(301, `https://${req.hostname}${req.originalUrl}`);
  }
  next();
}

/**
 * CSRF protection middleware using double-submit cookie pattern.
 * Sets a CSRF token cookie and validates the X-CSRF-Token header on state-changing requests.
 * @module middleware/security
 */
const crypto = require('crypto');
const cookieParser = require('cookie-parser');

/**
 * Returns cookie-parser middleware (required for CSRF).
 * @returns {import('express').RequestHandler}
 */
function csrfCookieParser() {
  return cookieParser();
}

/**
 * CSRF protection middleware using double-submit cookie pattern.
 * GET/HEAD/OPTIONS are exempt. Other methods require X-CSRF-Token header matching cookie.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function csrfProtection(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];

  // Auth endpoints are exempt since they don't have a cookie yet
  const exemptPaths = ['/api/auth/register', '/api/auth/login', '/api/auth/refresh'];

  // Set CSRF cookie if not present
  if (!req.cookies || !req.cookies['csrf-token']) {
    const token = crypto.randomBytes(32).toString('hex');
    res.cookie('csrf-token', token, {
      httpOnly: false, // Must be readable by JS
      sameSite: 'strict',
      secure: config.nodeEnv === 'production',
      path: '/',
    });
  }

  // Skip validation for safe methods and exempt paths
  if (safeMethods.includes(req.method) || exemptPaths.includes(req.path)) {
    return next();
  }

  const cookieToken = req.cookies && req.cookies['csrf-token'];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    const { AppError } = require('../utils/errors');
    return next(new AppError('FORBIDDEN', 'Invalid or missing CSRF token', 403));
  }

  next();
}

module.exports = {
  securityHeaders,
  corsMiddleware,
  httpsRedirect,
  csrfCookieParser,
  csrfProtection,
};
