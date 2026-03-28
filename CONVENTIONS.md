# Conventions

Shared conventions for all agents working on the productionization of this todo list application.

## Error Response Format

All API error responses MUST use this standard format:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": []
  }
}
```

### Standard Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Input validation failed |
| `UNAUTHORIZED` | 401 | Missing or invalid authentication |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource conflict (e.g., duplicate email) |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

## Environment Variable Naming

All environment variables MUST use the `TODO_APP_` prefix:

```
TODO_APP_PORT=3000
TODO_APP_DB_HOST=localhost
TODO_APP_DB_PORT=5432
TODO_APP_DB_NAME=todo_app
TODO_APP_DB_USER=todo_user
TODO_APP_DB_PASSWORD=<secret>
TODO_APP_JWT_SECRET=<secret>
TODO_APP_JWT_EXPIRY=15m
TODO_APP_REFRESH_TOKEN_EXPIRY=7d
TODO_APP_LOG_LEVEL=info
TODO_APP_NODE_ENV=development
TODO_APP_CORS_ORIGIN=http://localhost:8080
TODO_APP_REDIS_URL=redis://localhost:6379
TODO_APP_RATE_LIMIT_WINDOW_MS=900000
TODO_APP_RATE_LIMIT_MAX=100
```

## Logging Format

Use **winston** with structured JSON format for all logging:

```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "info",
  "message": "Request processed",
  "correlationId": "uuid-v4",
  "service": "todo-backend",
  "method": "GET",
  "path": "/api/todos",
  "statusCode": 200,
  "responseTime": 45
}
```

### Log Levels

- `error` — Unrecoverable errors, exceptions
- `warn` — Recoverable issues, deprecations
- `info` — Request lifecycle, business events
- `debug` — Detailed diagnostic info (dev only)

### Rules

- Never log secrets, passwords, or tokens
- Always include `correlationId` for request tracing
- Log to stdout/stderr only (for container compatibility)
- Never expose stack traces to API clients

## Branch Naming

All workstream branches follow:

```
productionize/<workstream>
```

Valid branches:
- `productionize/service-infra`
- `productionize/app-core`
- `productionize/unit-tests`
- `productionize/e2e-tests`

All branches fork from `productionize` and open PRs back to `productionize`.

## Commit Message Format

```
[workstream] description
```

Examples:
- `[service-infra] Add PostgreSQL migration scripts`
- `[app-core] Implement JWT authentication middleware`
- `[unit-tests] Add route handler test suite`
- `[e2e-tests] Add Playwright frontend tests`
- `[orchestrator] Add CONVENTIONS.md`

## Code Style

- Use `const` over `let` where possible; never use `var`
- Use async/await over callbacks/raw promises
- Use parameterized queries for all database operations (never string concatenation)
- Use meaningful variable names; no single-letter variables except loop iterators
- All new files must include appropriate JSDoc comments for exported functions

## Directory Structure

```
prototype-1/
├── backend/
│   ├── server.js
│   ├── routes/
│   ├── middleware/
│   ├── models/
│   ├── config/
│   ├── migrations/
│   └── utils/
├── frontend/
│   ├── index.html
│   ├── app.js
│   └── style.css
├── k8s/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── docker-compose.test.yml
├── Dockerfile.backend
├── Dockerfile.frontend
├── .env.example
├── CONVENTIONS.md
├── OBSERVABILITY.md
├── ARCHITECTURE.md
├── DEPLOYMENT.md
├── DEVELOPMENT.md
├── API.md
└── README.md
```

## Testing

- Unit tests: Jest with mocked dependencies
- Integration tests: Supertest against running server
- E2E tests: Playwright or Cypress
- Coverage target: >80%
- All tests must be runnable via `npm test`, `npm run test:e2e`, `npm run test:integration`
