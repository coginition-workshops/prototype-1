# Todo List Application

A production-ready todo list application built with Node.js, Express, PostgreSQL, and vanilla JavaScript. Features JWT authentication, input validation, security hardening, comprehensive test suites, Docker containerization, Kubernetes manifests, CI/CD pipelines, and observability.

## Architecture Overview

```
┌─────────────┐     ┌──────────────┐     ┌────────────┐
│   Frontend   │────▶│   Backend    │────▶│ PostgreSQL │
│ (nginx:alpine)│    │ (Node.js 18) │     │            │
└─────────────┘     └──────────────┘     └────────────┘
                          │
                          ▼
                    ┌────────────┐
                    │   Redis    │
                    │  (cache)   │
                    └────────────┘
```

- **Frontend**: Vanilla HTML/CSS/JS served via nginx with reverse proxy to backend
- **Backend**: Express API with JWT auth, validation, rate limiting, structured logging
- **Database**: PostgreSQL with migration framework
- **Cache**: Redis (scaffolded for future session/rate-limit storage)

## Prerequisites

- Node.js 18+
- Docker & Docker Compose (for containerized deployment)
- PostgreSQL 15+ (for local development without Docker)
- kubectl (for Kubernetes deployment)

## Quick Start (Docker)

```bash
# Clone and start all services
cp .env.example .env
# Edit .env with your secrets (especially TODO_APP_JWT_SECRET)
docker compose up --build
```

- Frontend: http://localhost:8080
- Backend API: http://localhost:3000
- Health check: http://localhost:3000/health
- Readiness: http://localhost:3000/health/ready
- Metrics: http://localhost:3000/metrics

## Quick Start (Local Development)

```bash
# Backend
cd backend
npm install
npm start
# Runs on http://localhost:3000

# Frontend (separate terminal)
cd frontend
python3 -m http.server 8080
# Runs on http://localhost:8080
```

## Environment Variables

All variables use the `TODO_APP_` prefix. See `.env.example` for the full list:

| Variable | Default | Description |
|----------|---------|-------------|
| `TODO_APP_PORT` | `3000` | Backend server port |
| `TODO_APP_NODE_ENV` | `development` | Environment (development/production) |
| `TODO_APP_JWT_SECRET` | (required in prod) | JWT signing secret |
| `TODO_APP_JWT_EXPIRY` | `15m` | Access token expiry |
| `TODO_APP_REFRESH_TOKEN_EXPIRY` | `7d` | Refresh token expiry |
| `TODO_APP_DB_HOST` | `localhost` | PostgreSQL host |
| `TODO_APP_DB_PORT` | `5432` | PostgreSQL port |
| `TODO_APP_DB_NAME` | `todo_app` | Database name |
| `TODO_APP_DB_USER` | `todo_user` | Database user |
| `TODO_APP_DB_PASSWORD` | (required) | Database password |
| `TODO_APP_CORS_ORIGIN` | `http://localhost:8080` | Allowed CORS origin |
| `TODO_APP_LOG_LEVEL` | `info` | Logging level |
| `TODO_APP_RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window (ms) |
| `TODO_APP_RATE_LIMIT_MAX` | `100` | Max requests per window |

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/register` | No | Register a new user |
| `POST` | `/api/auth/login` | No | Login and receive JWT |
| `POST` | `/api/auth/refresh` | No | Refresh access token |
| `POST` | `/api/auth/logout` | Yes | Logout (invalidate refresh token) |
| `GET` | `/api/todos` | Yes | List user's todos |
| `POST` | `/api/todos` | Yes | Create a new todo |
| `PUT` | `/api/todos/:id` | Yes | Toggle todo completion |
| `DELETE` | `/api/todos/:id` | Yes | Delete a todo |
| `GET` | `/health` | No | Liveness probe |
| `GET` | `/health/ready` | No | Readiness probe (includes DB check) |
| `GET` | `/metrics` | No | Prometheus metrics |

See [API.md](API.md) for full endpoint documentation with examples.

## Testing

```bash
# Unit tests
cd backend && npm test

# Unit tests with coverage
cd backend && npm run test:coverage

# Integration tests
npm run test:integration

# E2E tests (requires backend + frontend running)
npm run test:e2e

# Smoke tests
npm run test:smoke
```

## Deployment

- **Docker Compose**: `docker compose up --build`
- **Kubernetes**: Apply manifests from `k8s/` directory
- **CI/CD**: GitHub Actions workflows in `.github/workflows/`

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions.

## Documentation

- [CONVENTIONS.md](CONVENTIONS.md) - Coding standards and conventions
- [ARCHITECTURE.md](ARCHITECTURE.md) - System architecture and design
- [DEPLOYMENT.md](DEPLOYMENT.md) - Deployment guide
- [DEVELOPMENT.md](DEVELOPMENT.md) - Developer workflow
- [API.md](API.md) - API reference
- [OBSERVABILITY.md](OBSERVABILITY.md) - Logging, metrics, and tracing

## Project Structure

```
├── backend/
│   ├── config/          # Database, env, logger configuration
│   ├── middleware/       # Auth, validation, security, logging, metrics
│   ├── migrations/      # PostgreSQL migration scripts
│   ├── models/          # Data models (todo, user)
│   ├── routes/          # API route handlers (auth, todos)
│   ├── utils/           # Errors, logger, metrics utilities
│   ├── server.js        # Express application entry point
│   └── package.json
├── frontend/
│   ├── index.html       # Main HTML with login/register UI
│   ├── app.js           # Frontend JavaScript
│   └── style.css        # Styles
├── k8s/                 # Kubernetes manifests
├── tests/
│   ├── unit/            # Jest unit tests
│   ├── integration/     # Supertest API integration tests
│   ├── e2e/             # Playwright frontend E2E tests
│   └── smoke/           # Post-deployment smoke tests
├── .github/workflows/   # CI/CD pipelines
├── docker-compose.yml   # Production Docker Compose
├── docker-compose.test.yml # Test Docker Compose
├── Dockerfile.backend   # Backend Docker image
├── Dockerfile.frontend  # Frontend Docker image
└── .env.example         # Environment variable template
```
