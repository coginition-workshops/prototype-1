# Deployment Guide

## Infrastructure Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| Node.js | 18.x | 18.x LTS |
| PostgreSQL | 15.x | 15.x |
| Redis | 7.x | 7.x |
| Docker | 24.x | Latest |
| Kubernetes | 1.27+ | 1.28+ |

## Docker Compose Deployment

### 1. Configure Environment

```bash
cp .env.example .env
# Edit .env — at minimum set:
#   TODO_APP_JWT_SECRET=<long-random-string>
#   TODO_APP_DB_PASSWORD=<secure-password>
```

### 2. Start Services

```bash
docker compose up --build -d
```

This starts:
- **backend** (port 3000) — Node.js Express API
- **frontend** (port 8080) — nginx serving static files + reverse proxy
- **postgres** (port 5432) — PostgreSQL database
- **redis** (port 6379) — Redis cache

### 3. Run Database Migrations

```bash
docker compose exec backend npm run migrate
```

### 4. Verify

```bash
curl http://localhost:3000/health        # {"status":"ok"}
curl http://localhost:3000/health/ready  # {"status":"ready","database":"connected"}
curl http://localhost:3000/metrics       # Prometheus metrics
```

### 5. Stop Services

```bash
docker compose down        # Stop containers
docker compose down -v     # Stop and remove volumes (destroys data)
```

## Kubernetes Deployment

### Prerequisites

- kubectl configured with cluster access
- Container registry accessible from cluster
- PostgreSQL and Redis accessible (managed services or in-cluster)

### 1. Build and Push Images

```bash
docker build -f Dockerfile.backend -t <registry>/todo-backend:latest .
docker build -f Dockerfile.frontend -t <registry>/todo-frontend:latest .
docker push <registry>/todo-backend:latest
docker push <registry>/todo-frontend:latest
```

### 2. Configure Secrets

```bash
# Edit k8s/secret.yaml with base64-encoded values
echo -n 'your-jwt-secret' | base64
echo -n 'your-db-password' | base64

# Apply secrets
kubectl apply -f k8s/secret.yaml
```

### 3. Apply Manifests

```bash
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml
```

### 4. Run Migrations

```bash
kubectl apply -f k8s/migration-job.yaml
kubectl logs job/todo-migration -f
```

### 5. Verify

```bash
kubectl get pods -l app=todo-app
kubectl logs -l app=todo-app --tail=20
kubectl port-forward svc/todo-backend 3000:3000
curl http://localhost:3000/health
```

## CI/CD Pipeline

### GitHub Actions Workflows

| Workflow | Trigger | Steps |
|----------|---------|-------|
| `ci.yml` | Push / PR | Lint, unit tests, build Docker images |
| `cd.yml` | Merge to main | Deploy to staging; manual approval for production |
| `e2e-tests.yml` | Push / PR | Run E2E and integration tests |

### Staging Deployment

Automatic on merge to `main`. The CD workflow:
1. Builds Docker images
2. Pushes to container registry
3. Applies Kubernetes manifests to staging namespace
4. Runs smoke tests
5. Waits for manual approval before production

### Production Deployment

Requires manual approval in GitHub Actions after staging verification.

## Rollback Procedures

### Docker Compose

```bash
# Roll back to previous image
docker compose down
git checkout <previous-tag>
docker compose up --build -d
```

### Kubernetes

```bash
# Roll back deployment
kubectl rollout undo deployment/todo-backend
kubectl rollout undo deployment/todo-frontend

# Roll back database migration
docker compose exec backend npm run migrate:rollback
# Or in k8s: modify migration-job.yaml to run rollback
```

### Database Migration Rollback

```bash
cd backend
npm run migrate:rollback
```

## Monitoring Setup

### Health Checks

- **Liveness**: `GET /health` — returns 200 if process is alive
- **Readiness**: `GET /health/ready` — returns 200 if database is connected

### Prometheus Metrics

Exposed at `GET /metrics`:
- `http_requests_total` — Request count by method, path, status
- `http_request_duration_seconds` — Response time histogram
- `http_active_connections` — Current active connections

### Structured Logging

All logs are JSON-formatted (Winston) with:
- `timestamp`, `level`, `message`
- `correlationId` for request tracing
- `method`, `path`, `statusCode`, `responseTime`

See [OBSERVABILITY.md](OBSERVABILITY.md) for detailed observability documentation.

## Troubleshooting

### Backend Won't Start

1. Check environment variables: `TODO_APP_JWT_SECRET` must be set in production
2. Check database connectivity: `TODO_APP_DB_HOST`, `TODO_APP_DB_PORT`
3. Check logs: `docker compose logs backend`

### Database Connection Failed

1. Verify PostgreSQL is running: `docker compose ps postgres`
2. Check credentials in `.env`
3. Run migrations: `docker compose exec backend npm run migrate`

### Frontend Shows CORS Error

1. Verify `TODO_APP_CORS_ORIGIN` matches frontend URL
2. Check nginx.conf proxy configuration

### Rate Limiting Issues

Default: 100 requests per 15 minutes per IP. Adjust via:
- `TODO_APP_RATE_LIMIT_WINDOW_MS`
- `TODO_APP_RATE_LIMIT_MAX`
