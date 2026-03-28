# API Reference

## Base URL

- **Local Development**: `http://localhost:3000`
- **Docker**: `http://localhost:3000` (proxied via nginx at `http://localhost:8080/api`)

## Authentication

The API uses JWT (JSON Web Token) bearer authentication. Include the token in the `Authorization` header:

```
Authorization: Bearer <access_token>
```

### CSRF Protection

State-changing requests (POST, PUT, DELETE) require a CSRF token. The frontend fetches it from `/api/csrf-token` and includes it as a cookie.

---

## Endpoints

### Auth

#### POST /api/auth/register

Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (201):**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "email": "user@example.com"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
| Status | Code | Description |
|--------|------|-------------|
| 400 | VALIDATION_ERROR | Invalid email or password too short |
| 409 | CONFLICT | Email already registered |

#### POST /api/auth/login

Authenticate and receive tokens.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "email": "user@example.com"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
| Status | Code | Description |
|--------|------|-------------|
| 400 | VALIDATION_ERROR | Missing email or password |
| 401 | AUTHENTICATION_ERROR | Invalid credentials |

#### POST /api/auth/refresh

Refresh an expired access token.

**Request:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
| Status | Code | Description |
|--------|------|-------------|
| 401 | AUTHENTICATION_ERROR | Invalid or expired refresh token |

#### POST /api/auth/logout

Invalidate the current refresh token.

**Headers:** `Authorization: Bearer <access_token>`

**Response (200):**
```json
{
  "message": "Logged out successfully"
}
```

---

### Todos

All todo endpoints require authentication.

#### GET /api/todos

List all todos for the authenticated user.

**Headers:** `Authorization: Bearer <access_token>`

**Response (200):**
```json
[
  {
    "id": 1,
    "text": "Buy groceries",
    "completed": false,
    "user_id": 1,
    "created_at": "2025-01-01T00:00:00.000Z",
    "updated_at": "2025-01-01T00:00:00.000Z"
  }
]
```

#### POST /api/todos

Create a new todo.

**Headers:** `Authorization: Bearer <access_token>`

**Request:**
```json
{
  "text": "Buy groceries"
}
```

**Response (201):**
```json
{
  "id": 2,
  "text": "Buy groceries",
  "completed": false,
  "user_id": 1,
  "created_at": "2025-01-01T00:00:00.000Z",
  "updated_at": "2025-01-01T00:00:00.000Z"
}
```

**Errors:**
| Status | Code | Description |
|--------|------|-------------|
| 400 | VALIDATION_ERROR | Text is required, max 500 chars |
| 401 | AUTHENTICATION_ERROR | Missing or invalid token |

#### PUT /api/todos/:id

Toggle the completed status of a todo.

**Headers:** `Authorization: Bearer <access_token>`

**Response (200):**
```json
{
  "id": 1,
  "text": "Buy groceries",
  "completed": true,
  "user_id": 1,
  "created_at": "2025-01-01T00:00:00.000Z",
  "updated_at": "2025-01-01T12:00:00.000Z"
}
```

**Errors:**
| Status | Code | Description |
|--------|------|-------------|
| 401 | AUTHENTICATION_ERROR | Missing or invalid token |
| 404 | NOT_FOUND | Todo not found or belongs to another user |

#### DELETE /api/todos/:id

Delete a todo.

**Headers:** `Authorization: Bearer <access_token>`

**Response (204):** No content

**Errors:**
| Status | Code | Description |
|--------|------|-------------|
| 401 | AUTHENTICATION_ERROR | Missing or invalid token |
| 404 | NOT_FOUND | Todo not found or belongs to another user |

---

### Health & Observability

#### GET /health

Liveness probe. Returns 200 if the process is running.

**Response (200):**
```json
{
  "status": "ok"
}
```

#### GET /health/ready

Readiness probe. Returns 200 if the application and database are ready.

**Response (200):**
```json
{
  "status": "ready",
  "database": "connected"
}
```

**Response (503):**
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Database is not available",
    "details": [{ "component": "database", "status": "disconnected" }]
  }
}
```

#### GET /metrics

Prometheus metrics endpoint. Returns metrics in Prometheus text format.

**Metrics exposed:**
- `http_requests_total` — Counter of HTTP requests (labels: method, path, status)
- `http_request_duration_seconds` — Histogram of request durations
- `http_active_connections` — Gauge of active connections

---

## Error Response Format

All errors follow the standard format from [CONVENTIONS.md](CONVENTIONS.md):

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": []
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| VALIDATION_ERROR | 400 | Invalid input data |
| AUTHENTICATION_ERROR | 401 | Missing or invalid credentials |
| AUTHORIZATION_ERROR | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource not found |
| CONFLICT | 409 | Resource conflict (e.g., duplicate email) |
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error (details hidden from client) |

---

## Rate Limiting

| Endpoint | Window | Max Requests |
|----------|--------|-------------|
| `/api/*` (general) | 15 minutes | 100 |
| `/api/auth/*` | 15 minutes | 20 |

Rate limit headers are included in responses:
- `X-RateLimit-Limit` — Maximum requests allowed
- `X-RateLimit-Remaining` — Requests remaining in window
- `X-RateLimit-Reset` — Timestamp when window resets

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | For protected routes | `Bearer <JWT>` |
| `Content-Type` | For POST/PUT | `application/json` |
| `X-Correlation-Id` | Optional | Request tracing ID (auto-generated if absent) |

## Response Headers

| Header | Description |
|--------|-------------|
| `X-Correlation-Id` | Request tracing correlation ID |
| `X-RateLimit-*` | Rate limiting information |
| Various security headers | Set by helmet.js |
