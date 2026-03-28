# Observability

Guide to monitoring, logging, and tracing for the Todo application.

## Structured Logging

The application uses **winston** for structured JSON logging, outputting to stdout/stderr for container compatibility.

### Log Format

All log entries follow this JSON structure:

```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "info",
  "message": "Request processed",
  "correlationId": "550e8400-e29b-41d4-a716-446655440000",
  "service": "todo-backend",
  "method": "GET",
  "path": "/api/todos",
  "statusCode": 200,
  "responseTime": 45
}
```

### Log Levels

| Level   | Usage                                      |
|---------|--------------------------------------------|
| `error` | Unrecoverable errors, exceptions           |
| `warn`  | Recoverable issues, deprecations           |
| `info`  | Request lifecycle, business events         |
| `debug` | Detailed diagnostic info (development only)|

Configure via `TODO_APP_LOG_LEVEL` environment variable (default: `info`).

### Rules

- Never log secrets, passwords, or tokens
- Always include `correlationId` for request tracing
- Log to stdout/stderr only (for container compatibility)
- Never expose stack traces to API clients

## Request Tracing

Every request is assigned a **correlation ID** (UUID v4) via the `correlationId` middleware.

### How It Works

1. Incoming requests are checked for an `X-Correlation-ID` header
2. If present, the existing ID is reused (for cross-service tracing)
3. If absent, a new UUID v4 is generated
4. The ID is attached to `req.correlationId` for use in handlers
5. The ID is returned in the `X-Correlation-ID` response header
6. All log entries include the correlation ID

### Cross-Service Tracing

When calling downstream services, forward the `X-Correlation-ID` header to maintain trace continuity across the request chain.

## Prometheus Metrics

Metrics are collected via `prom-client` and exposed at the `/metrics` endpoint in Prometheus text format.

### Available Metrics

| Metric                          | Type      | Labels                          | Description                      |
|---------------------------------|-----------|---------------------------------|----------------------------------|
| `http_requests_total`           | Counter   | `method`, `route`, `status_code`| Total HTTP requests              |
| `http_response_time_seconds`    | Histogram | `method`, `route`, `status_code`| Response time distribution       |
| `http_errors_total`             | Counter   | `method`, `route`, `status_code`| HTTP errors (status >= 400)      |
| `http_active_connections`       | Gauge     | —                               | Currently active connections     |

Default Node.js runtime metrics (GC, event loop, memory) are also collected automatically.

### Histogram Buckets

Response time histogram uses these bucket boundaries (in seconds):

```
0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10
```

### Scrape Configuration

Add to your Prometheus `prometheus.yml`:

```yaml
scrape_configs:
  - job_name: 'todo-backend'
    scrape_interval: 15s
    static_configs:
      - targets: ['todo-backend:3000']
    metrics_path: /metrics
```

## Health Check Endpoints

| Endpoint         | Type       | Description                                |
|------------------|------------|--------------------------------------------|
| `GET /health`    | Liveness   | Returns `{ "status": "ok" }` if process is running |
| `GET /health/ready` | Readiness | Checks database connectivity; returns 503 if unavailable |

### Readiness Response (Healthy)

```json
{
  "status": "ready",
  "database": "connected"
}
```

### Readiness Response (Unhealthy)

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Database is not available",
    "details": [{ "component": "database", "status": "disconnected" }]
  }
}
```

## Kubernetes Integration

Liveness and readiness probes are configured in `k8s/deployment.yaml`:

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 15

readinessProbe:
  httpGet:
    path: /health/ready
    port: 3000
  initialDelaySeconds: 5
  periodSeconds: 10
```

## Alerting Recommendations

| Alert                        | Condition                                     | Severity |
|------------------------------|-----------------------------------------------|----------|
| High Error Rate              | `http_errors_total` > 5% of total requests    | Critical |
| Slow Response Time           | p99 `http_response_time_seconds` > 2s         | Warning  |
| Database Unavailable         | `/health/ready` returns 503 for > 30s         | Critical |
| High Active Connections      | `http_active_connections` > 80% of pool max   | Warning  |
