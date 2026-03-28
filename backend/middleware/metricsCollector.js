const {
  httpRequestCount,
  httpResponseTimeHistogram,
  httpErrorCount,
  activeConnections,
} = require('../utils/metrics');

/**
 * Middleware to collect Prometheus metrics for each request.
 * Tracks request count, response time histogram, error count, and active connections.
 */
const metricsCollector = (req, res, next) => {
  activeConnections.inc();
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    activeConnections.dec();
    const durationNs = Number(process.hrtime.bigint() - startTime);
    const durationSeconds = durationNs / 1e9;
    const route = req.route ? req.route.path : req.path;
    const labels = {
      method: req.method,
      route,
      status_code: res.statusCode,
    };

    httpRequestCount.inc(labels);
    httpResponseTimeHistogram.observe(labels, durationSeconds);

    if (res.statusCode >= 400) {
      httpErrorCount.inc(labels);
    }
  });

  next();
};

module.exports = metricsCollector;
