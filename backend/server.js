/**
 * Express application entry point.
 * Wires up all middleware and routes per CONVENTIONS.md.
 * @module server
 */

const express = require('express');
const { validateEnv, config } = require('./config/env');
const logger = require('./config/logger');
const { requestLogger } = require('./middleware/requestLogger');
const { errorHandler } = require('./middleware/errorHandler');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');
const {
  securityHeaders,
  corsMiddleware,
  httpsRedirect,
  csrfCookieParser,
  csrfProtection,
} = require('./middleware/security');
const todosRouter = require('./routes/todos');
const authRouter = require('./routes/auth');

// Validate environment variables on startup
validateEnv();

const app = express();

// Trust proxy (for rate limiting and HTTPS redirect behind load balancer)
app.set('trust proxy', 1);

// HTTPS redirect (production only)
app.use(httpsRedirect);

// Security headers (helmet)
app.use(securityHeaders());

// CORS
app.use(corsMiddleware());

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

// Cookie parser (for CSRF)
app.use(csrfCookieParser());

// Request logging
app.use(requestLogger);

// General rate limiting
app.use('/api/', apiLimiter);

// Stricter rate limiting on auth endpoints
app.use('/api/auth', authLimiter);

// CSRF protection for state-changing operations
app.use(csrfProtection);

// Health check (no auth required)
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Serve security.txt per RFC 9116
app.get('/.well-known/security.txt', (req, res) => {
  res.type('text/plain').send(
    [
      'Contact: mailto:security@example.com',
      `Expires: ${new Date(Date.now() + 365 * 86400000).toISOString()}`,
      'Preferred-Languages: en',
      'Canonical: https://example.com/.well-known/security.txt',
    ].join('\n')
  );
});

// CSRF token endpoint — lets frontend fetch a CSRF token
app.get('/api/csrf-token', (req, res) => {
  const csrfToken = req.cookies['csrf-token'];
  res.json({ csrfToken: csrfToken || '' });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/todos', todosRouter);

// 404 handler for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
      details: [],
    },
  });
});

// Centralized error handler (must be last)
app.use(errorHandler);

// Start server
app.listen(config.port, () => {
  logger.info({
    message: `Backend server running on http://localhost:${config.port}`,
    port: config.port,
    nodeEnv: config.nodeEnv,
  });
});

module.exports = app;
