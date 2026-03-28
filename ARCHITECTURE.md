# Architecture

## System Overview

The Todo List application follows a standard three-tier architecture with a frontend, backend API, and database layer, enhanced with security, observability, and container orchestration.

```
                    ┌─────────────────────────────────────────────┐
                    │              Kubernetes Cluster              │
                    │                                             │
┌──────────┐       │  ┌───────────┐    ┌───────────────────────┐ │
│  Browser  │──────▶│  │  Ingress   │───▶│     Frontend Pod      │ │
│  Client   │       │  │ Controller │    │  (nginx:alpine)       │ │
└──────────┘       │  └───────────┘    │  - Static HTML/CSS/JS  │ │
                    │        │          │  - Reverse proxy /api  │ │
                    │        │          └───────────────────────┘ │
                    │        │                     │               │
                    │        │                     ▼               │
                    │        │          ┌───────────────────────┐ │
                    │        └─────────▶│     Backend Pod        │ │
                    │                   │  (node:18-alpine)      │ │
                    │                   │  - Express.js API      │ │
                    │                   │  - JWT Auth             │ │
                    │                   │  - Input Validation     │ │
                    │                   │  - Rate Limiting        │ │
                    │                   │  - Structured Logging   │ │
                    │                   │  - Prometheus Metrics   │ │
                    │                   └───────────┬─────────────┘ │
                    │                       │               │       │
                    │                       ▼               ▼       │
                    │            ┌──────────────┐ ┌──────────────┐ │
                    │            │  PostgreSQL   │ │    Redis     │ │
                    │            │  (Primary DB) │ │   (Cache)    │ │
                    │            └──────────────┘ └──────────────┘ │
                    └─────────────────────────────────────────────┘
```

## Component Descriptions

### Frontend (`frontend/`)
- **Technology**: Vanilla HTML, CSS, JavaScript
- **Serving**: nginx:alpine container with reverse proxy configuration
- **Features**: Login/register UI, JWT token management, CSRF token handling, todo CRUD operations
- **Communication**: REST API calls to backend via nginx reverse proxy

### Backend (`backend/`)
- **Technology**: Node.js 18 + Express.js
- **Entry Point**: `server.js` — wires up all middleware and routes
- **Architecture**: Layered middleware pipeline

#### Middleware Stack (order matters)
1. `httpsRedirect` — Redirects HTTP to HTTPS in production
2. `securityHeaders` — Helmet.js security headers with CSP
3. `corsMiddleware` — CORS restricted to configured origins
4. `express.json` — Body parsing with 10kb limit
5. `csrfCookieParser` — Cookie parser for CSRF tokens
6. `requestLogger` — Structured JSON logging with correlation IDs
7. `metricsCollector` — Prometheus request metrics
8. `apiLimiter` — General rate limiting on `/api/`
9. `authLimiter` — Stricter rate limiting on `/api/auth`
10. `csrfProtection` — Double-submit cookie CSRF protection

#### Route Handlers
- `routes/auth.js` — Registration, login, token refresh, logout
- `routes/todos.js` — CRUD operations scoped to authenticated user

#### Data Layer
- `models/user.js` — User model (in-memory, designed for PostgreSQL migration)
- `models/todo.js` — Todo model (PostgreSQL via `pg` with parameterized queries)
- `config/database.js` — PostgreSQL connection pool management
- `migrations/` — Database migration framework with up/down support

### Database
- **Technology**: PostgreSQL 15
- **Schema**: `todos` table with `id`, `user_id`, `text`, `completed`, `created_at`, `updated_at`
- **Connection**: Pool-based via `pg` library with configurable pool size
- **Migrations**: Tracked in `_migrations` table with rollback capability

### Cache Layer
- **Technology**: Redis
- **Status**: Scaffolded in Docker Compose for future rate limiting and session storage

## Data Flow

### Authentication Flow
```
Client → POST /api/auth/register → Validate input → Hash password → Store user → Return JWT
Client → POST /api/auth/login → Validate credentials → Generate JWT + Refresh Token → Return tokens
Client → POST /api/auth/refresh → Validate refresh token → Rotate tokens → Return new JWT
Client → API request → Auth middleware verifies JWT → Extract user_id → Route handler
```

### Todo CRUD Flow
```
Client → Authorization: Bearer <JWT> → Auth middleware → Extract user_id
  GET    /api/todos     → Find all todos WHERE user_id = $1
  POST   /api/todos     → Validate text → INSERT todo with user_id
  PUT    /api/todos/:id → Toggle completed WHERE id = $1 AND user_id = $2
  DELETE /api/todos/:id → DELETE WHERE id = $1 AND user_id = $2
```

### Request Lifecycle
```
Request → HTTPS Redirect → Security Headers → CORS → Body Parse → Cookie Parse
  → Correlation ID Assignment → Request Logging → Metrics Collection
  → Rate Limiting → CSRF Check → Route Handler → Error Handler → Response
```

## Security Architecture

| Layer | Implementation |
|-------|---------------|
| Transport | HTTPS redirect, HSTS via helmet |
| Headers | helmet.js (CSP, X-Frame-Options, etc.) |
| Authentication | JWT with bcrypt password hashing |
| Authorization | User-scoped data access (user_id filtering) |
| Input | express-validator + XSS sanitization |
| CSRF | Double-submit cookie pattern |
| Rate Limiting | express-rate-limit (general + auth-specific) |
| SQL Injection | Parameterized queries via `pg` |
| Logging | Structured JSON, no secrets in logs |

## Scaling Considerations

- **Horizontal Scaling**: Backend is stateless (JWT-based auth); scale via HPA in Kubernetes
- **Database**: Connection pooling configured; add read replicas for read-heavy workloads
- **Cache**: Redis prepared for centralized rate limiting across replicas
- **Ingress**: Kubernetes Ingress with TLS termination
- **Observability**: Prometheus metrics + structured logging for monitoring at scale
