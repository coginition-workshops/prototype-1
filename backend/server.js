/**
 * Express application entry point.
 * Wires up all middleware and routes per CONVENTIONS.md.
 * Combines service-infra (DB, metrics, observability) and app-core (auth, security) layers.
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
const metricsCollector = require('./middleware/metricsCollector');
const { register } = require('./utils/metrics');
const { isHealthy } = require('./config/database');
const todosRouter = require('./routes/todos');
const authRouter = require('./routes/auth');

// Validate environment variables on startup
validateEnv();

const app = express();
const PORT = parseInt(process.env.TODO_APP_PORT, 10) || config.port || 3000;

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

// Request logging (includes correlation ID assignment)
app.use(requestLogger);

// Prometheus metrics collector
app.use(metricsCollector);

// General rate limiting
app.use('/api/', apiLimiter);

// Stricter rate limiting on auth endpoints
app.use('/api/auth', authLimiter);

// CSRF protection for state-changing operations
app.use(csrfProtection);

// Health check (no auth required) - liveness probe
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Readiness probe - checks database connection
app.get('/health/ready', async (req, res) => {
  try {
    const dbHealthy = await isHealthy();
    if (dbHealthy) {
      res.json({ status: 'ready', database: 'connected' });
    } else {
      res.status(503).json({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Database is not available',
          details: [{ component: 'database', status: 'disconnected' }],
        },
      });
    }
  } catch (error) {
    logger.error('Readiness check failed', {
      correlationId: req.correlationId,
      error: error.message,
    });
    res.status(503).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Readiness check failed',
        details: [],
      },
    });
  }
});

// Prometheus metrics endpoint
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (error) {
    logger.error('Failed to collect metrics', {
      correlationId: req.correlationId,
      error: error.message,
    });
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to collect metrics',
        details: [],
      },
    });
  }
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

// CSRF token endpoint - lets frontend fetch a CSRF token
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
/* istanbul ignore next */
if (require.main === module) {
  app.listen(PORT, () => {
    logger.info({
      message: `Backend server running on http://localhost:${PORT}`,
      port: PORT,
      nodeEnv: process.env.TODO_APP_NODE_ENV || 'development',
    });
  });
}

module.exports = app;
