# Kubernetes Deployment - Frontend + Backend Integration

## Overview

✅ **YES**, the Kubernetes deployment now includes **BOTH frontend and backend** for each service.

Each service is deployed as a **monolithic container** that includes:
1. **Backend Go API** - Serving REST endpoints at `/api/v1/*`
2. **Frontend React App** - Built and served as static files from `/static/*`
3. **Health checks** - At `/health` and `/ready`

## How It Works

### Multi-Stage Docker Builds

Each Dockerfile has 3 stages:

```dockerfile
# Stage 1: Build Go backend
FROM golang:1.21-alpine AS backend-builder
RUN go build -o <service-name> ./backend

# Stage 2: Build React frontend  
FROM node:18-alpine AS frontend-builder
RUN npm ci && npm run build

# Stage 3: Final image
FROM alpine:latest
COPY --from=backend-builder /app/<service-name> .
COPY --from=frontend-builder /app/frontend/build ./frontend/build
CMD ["./<service-name>"]
```

### Backend Serves Frontend

Each Go backend (using Gin framework) is configured to:

1. **Serve API routes** under `/api/v1/*`
2. **Serve static files** from `./frontend/build/static` at `/static/*`
3. **Serve index.html** for all non-API routes (SPA routing)

Example from `main.go`:
```go
// API routes
v1 := router.Group("/api/v1")
v1.Use(middleware.AuthMiddleware())
{
    // ... API handlers
}

// Serve static frontend files
router.Static("/static", "./frontend/build/static")
router.StaticFile("/favicon.ico", "./frontend/build/favicon.ico")
router.StaticFile("/manifest.json", "./frontend/build/manifest.json")

// Serve index.html for all non-API routes (SPA routing)
router.NoRoute(func(c *gin.Context) {
    c.File("./frontend/build/index.html")
})
```

## Service Architecture

### 1. Home Service (Port 30080)

**Frontend Pages:**
- `/` - Login page
- `/services` - Service catalog

**Backend APIs:**
- `POST /api/v1/auth/login` - User authentication
- `GET /api/v1/auth/me` - Get current user
- `GET /api/v1/services` - List available services

**Container Contents:**
- `home-service` (binary) - 12MB
- `frontend/build/` - React production build (~2MB)

### 2. Smart Observe Service (Port 30081)

**Frontend Pages:**
- `/smart-observe` - Dashboard
- `/metrics-onboarding` - Onboard new metrics
- `/metrics-list` - View all metrics
- `/projects` - Project management

**Backend APIs:**
- `GET /api/v1/metrics` - List metrics
- `POST /api/v1/metrics` - Create metric
- `GET /api/v1/teams` - List teams
- `GET /api/v1/services` - List services
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project

**Container Contents:**
- `smart-observe-service` (binary) - 54MB (includes SQLite)
- `frontend/build/` - React production build (~2MB)
- `/data/` - SQLite database (persistent volume)

### 3. MCP Query Service (Port 30082)

**Frontend Pages:**
- `/` - Query interface

**Backend APIs:**
- `POST /api/v1/mcp/query` - Execute MCP query
- `POST /api/v1/mcp/threshold` - Add threshold
- `GET /api/v1/mcp/thresholds` - Get thresholds

**Container Contents:**
- `mcp-query-service` (binary) - 12MB
- `frontend/build/` - React production build (~2MB)

## Deployment Process

When you run `./deploy-k8s.sh`, it:

1. **Builds Docker images** with both frontend and backend:
   ```bash
   docker build -t home-service:latest -f svcs/home-service/Dockerfile .
   docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .
   docker build -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .
   ```

2. **Deploys to Kubernetes** with NodePort services:
   - Each pod contains the complete application
   - No separate frontend/backend pods needed

3. **Services are accessible** immediately:
   - http://localhost:30080 → Home service (login UI + API)
   - http://localhost:30081 → Smart Observe (dashboard UI + API)
   - http://localhost:30082 → MCP Query (query UI + API)

## Why This Approach?

### ✅ Advantages

1. **Simplified Deployment**: Single container per service
2. **No CORS Issues**: Frontend and API on same origin
3. **Easier Development**: Same port for dev and production
4. **Smaller Footprint**: No separate nginx containers needed
5. **Built-in Security**: Backend validates all frontend requests

### ⚠️ Considerations

1. **Image Size**: ~50-60MB per service (Go + React build)
2. **Rebuild Required**: Any frontend change requires full rebuild
3. **Scaling**: Frontend and backend scale together

## Alternative: Separate Frontend Deployment

If you prefer separate frontend/backend deployments (e.g., for independent scaling):

1. Create separate Dockerfile for frontend (nginx serving React)
2. Create separate Kubernetes deployments
3. Configure CORS properly
4. Use Ingress for routing

This current setup is optimized for **simplicity and local development**.

## Testing the Deployment

After deployment, verify both frontend and backend:

```bash
# Deploy
./deploy-k8s.sh

# Wait for pods
kubectl wait --for=condition=ready pod -l app=home-service -n platform-services

# Test frontend (should return HTML)
curl http://localhost:30080/

# Test backend API (should return JSON)
curl http://localhost:30080/health

# Test React routing (should return HTML)
curl http://localhost:30080/services

# Test API endpoint
curl -X POST http://localhost:30080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'
```

## Image Contents

You can inspect what's in the Docker images:

```bash
# Build an image
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .

# Inspect the image
docker run --rm -it smart-observe-service:latest ls -la
# Output shows:
# - smart-observe-service (binary)
# - frontend/build/index.html
# - frontend/build/static/js/
# - frontend/build/static/css/

# Check binary
docker run --rm -it smart-observe-service:latest ./smart-observe-service --help
```

## Summary

✅ **Both frontend and backend are deployed together**
- Single Docker image per service
- Backend serves both API and static files
- Production-ready React builds included
- No separate nginx or frontend containers needed
- Access everything via single port per service

This is a **monolithic microservice architecture** where each service is self-contained but services communicate via REST APIs.
