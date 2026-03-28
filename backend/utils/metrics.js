const promClient = require('prom-client');

/**
 * Prometheus metrics registry and custom metrics.
 * Exposes request count, response time histogram, error rate, and active connections.
 */

const register = new promClient.Registry();

// Add default Node.js metrics (GC, event loop, memory, etc.)
promClient.collectDefaultMetrics({ register });

/**
 * Counter for total HTTP requests, labeled by method, route, and status code.
 */
const httpRequestCount = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

/**
 * Histogram for HTTP response time in seconds.
 */
const httpResponseTimeHistogram = new promClient.Histogram({
  name: 'http_response_time_seconds',
  help: 'HTTP response time in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

/**
 * Counter for HTTP errors (status >= 400).
 */
const httpErrorCount = new promClient.Counter({
  name: 'http_errors_total',
  help: 'Total number of HTTP errors',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

/**
 * Gauge for currently active connections.
 */
const activeConnections = new promClient.Gauge({
  name: 'http_active_connections',
  help: 'Number of active HTTP connections',
  registers: [register],
});

module.exports = {
  register,
  httpRequestCount,
  httpResponseTimeHistogram,
  httpErrorCount,
  activeConnections,
};
