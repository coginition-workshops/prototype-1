const express = require('express');
const cors = require('cors');
const todosRouter = require('./routes/todos');
const correlationId = require('./middleware/correlationId');
const requestLogger = require('./middleware/requestLogger');
const metricsCollector = require('./middleware/metricsCollector');
const { register } = require('./utils/metrics');
const { isHealthy } = require('./config/database');
const logger = require('./utils/logger');

const app = express();
const PORT = parseInt(process.env.TODO_APP_PORT, 10) || 3000;

// Middleware
app.use(cors({ origin: process.env.TODO_APP_CORS_ORIGIN || '*' }));
app.use(express.json());
app.use(correlationId);
app.use(requestLogger);
app.use(metricsCollector);

// Routes
app.use('/api/todos', todosRouter);

/**
 * GET /health
 * Liveness probe - indicates the process is running.
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

/**
 * GET /health/ready
 * Readiness probe - checks that the database connection is healthy.
 */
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

/**
 * GET /metrics
 * Prometheus metrics endpoint.
 */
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

app.listen(PORT, () => {
  logger.info('Server started', {
    port: PORT,
    nodeEnv: process.env.TODO_APP_NODE_ENV || 'development',
  });
});

module.exports = app;
