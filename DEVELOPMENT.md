# Development Guide

## Getting Started

### Prerequisites

- Node.js 18+ (recommended: use nvm)
- Docker & Docker Compose (for database and full-stack testing)
- Git

### Initial Setup

```bash
# Clone the repository
git clone <repo-url>
cd prototype-1

# Install root dependencies (husky, test runners)
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Copy environment template
cp .env.example .env
# Edit .env with local development values
```

### Running Locally

**Option 1: Full stack via Docker Compose**
```bash
docker compose up --build
# Frontend: http://localhost:8080
# Backend:  http://localhost:3000
```

**Option 2: Backend only (local Node.js)**
```bash
cd backend
npm start
# API: http://localhost:3000
```

**Option 3: Frontend only (Python HTTP server)**
```bash
cd frontend
python3 -m http.server 8080
# UI: http://localhost:8080
```

## Development Workflow

### Branch Strategy

- `main` — Production-ready code
- `productionize` — Integration branch for productionization work
- Feature branches: `productionize/<workstream>` or `devin/<timestamp>-<slug>`

### Commit Messages

Follow the convention from [CONVENTIONS.md](CONVENTIONS.md):
```
[workstream] description

Examples:
[service-infra] Add PostgreSQL connection pooling
[app-core] Implement JWT authentication middleware
[unit-tests] Add auth middleware test suite
[e2e-tests] Add todo lifecycle E2E tests
[orchestrator] Merge unit-tests into productionize
```

### Pre-commit Hooks

Husky is configured to run linting before each commit:
```bash
# Hooks are installed automatically via npm install (prepare script)
# Manual install if needed:
npx husky install
```

## Testing Strategy

### Test Pyramid

```
       ┌─────────┐
       │  E2E    │  Playwright browser tests
       │  Tests  │  (tests/e2e/)
       ├─────────┤
       │Integration│ Supertest API tests against running server
       │  Tests   │  (tests/integration/)
       ├──────────┤
       │  Unit    │  Jest tests with mocked dependencies
       │  Tests   │  (tests/unit/)
       └──────────┘
```

### Running Tests

```bash
# Unit tests (fast, no external deps)
cd backend && npm test

# Unit tests with coverage report
cd backend && npm run test:coverage

# Integration tests (requires backend running)
npm run test:integration

# E2E tests (requires full stack running)
npm run test:e2e

# Smoke tests (quick post-deployment verification)
npm run test:smoke
```

### Coverage Requirements

Minimum 80% coverage enforced via Jest configuration:
- Branches: 80%
- Functions: 80%
- Lines: 80%
- Statements: 80%

Coverage reports are generated in `coverage/` directory (gitignored).

### Writing Tests

**Unit tests** (`tests/unit/`):
- Mirror the `backend/` directory structure
- Mock external dependencies (database, bcrypt, JWT)
- Test individual functions and middleware in isolation
- Use `supertest` for HTTP-level route testing

**Integration tests** (`tests/integration/`):
- Test real API flows against a running server
- Use `supertest` with the Express app
- Test auth flows, CRUD operations, error handling

**E2E tests** (`tests/e2e/`):
- Playwright browser automation
- Test full user workflows through the UI
- Require both frontend and backend running

## Code Style

### Directory Structure

```
backend/
├── config/       # Configuration modules (database, env, logger)
├── middleware/    # Express middleware (auth, validation, security, logging)
├── migrations/   # Database migration scripts
├── models/       # Data access layer
├── routes/       # Route handlers
├── utils/        # Shared utilities (errors, metrics)
└── server.js     # Application entry point
```

### Conventions

- **Error responses**: Always use the standard format from CONVENTIONS.md
- **Environment variables**: Use `TODO_APP_` prefix
- **Logging**: Use Winston logger (`require('./config/logger')`) — never `console.log`
- **Imports**: CommonJS `require()` — group by stdlib, external, internal
- **Error handling**: Throw custom errors from `utils/errors.js`; let error handler middleware format responses

### Adding New Routes

1. Create route file in `backend/routes/`
2. Add validation middleware if needed (`backend/middleware/validate.js`)
3. Register route in `backend/server.js`
4. Add unit tests in `tests/unit/routes/`
5. Add integration test cases in `tests/integration/`

### Adding New Middleware

1. Create middleware file in `backend/middleware/`
2. Wire into the middleware stack in `server.js` (order matters)
3. Add unit tests in `tests/unit/`

## Database Migrations

### Creating a Migration

Add a new file in `backend/migrations/` following the naming convention:
```
NNN_description.js
```

Each migration exports `up(pool)` and `down(pool)` functions:
```javascript
module.exports = {
  async up(pool) {
    await pool.query(`CREATE TABLE ...`);
  },
  async down(pool) {
    await pool.query(`DROP TABLE IF EXISTS ...`);
  }
};
```

### Running Migrations

```bash
cd backend
npm run migrate            # Apply pending migrations
npm run migrate:rollback   # Rollback last migration
```

## Troubleshooting

### Port Already in Use

```bash
lsof -i :3000  # Find process using port 3000
kill <PID>
```

### Node Module Issues

```bash
rm -rf node_modules package-lock.json
npm install
```

### Docker Build Cache

```bash
docker compose build --no-cache
```
