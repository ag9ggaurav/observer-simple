# Kubernetes Deployment Summary

## ✅ Answer: YES - Both Frontend and Backend are Deployed

Each service Docker image contains:
- **Go Backend Binary** - Compiled API server
- **React Frontend Build** - Production-optimized static files
- **Single Port** - Both served from the same container

## What Gets Deployed

### Service Components

| Service | Backend | Frontend | Database | Port |
|---------|---------|----------|----------|------|
| home-service | ✅ Go API | ✅ React SPA | ❌ | 30080 |
| smart-observe-service | ✅ Go API | ✅ React SPA | ✅ SQLite | 30081 |
| mcp-query-service | ✅ Go API | ✅ React SPA | ❌ | 30082 |

### Docker Image Contents

Each final Docker image includes:

```
/root/
├── <service-name>              # Go binary (12-54MB)
└── frontend/
    └── build/
        ├── index.html          # React entry point
        ├── static/
        │   ├── js/             # Bundled JavaScript
        │   ├── css/            # Bundled CSS
        │   └── media/          # Images, fonts, etc.
        ├── favicon.ico
        └── manifest.json
```

## How It Works

### Multi-Stage Docker Build

Each `Dockerfile` has 3 stages:

**Stage 1: Build Backend**
```dockerfile
FROM golang:1.21-alpine AS backend-builder
COPY svcs/<service>/backend ./
RUN go build -o <service-name> ./backend
```

**Stage 2: Build Frontend**
```dockerfile
FROM node:18-alpine AS frontend-builder
COPY svcs/<service>/frontend ./
RUN npm ci && npm run build
```

**Stage 3: Combine in Final Image**
```dockerfile
FROM alpine:latest
COPY --from=backend-builder /app/<service-name> .
COPY --from=frontend-builder /app/frontend/build ./frontend/build
CMD ["./<service-name>"]
```

### Backend Serves Frontend

The Go backend (Gin framework) handles both:

1. **API Routes**: `/api/v1/*` → Go handlers
2. **Static Files**: `/static/*` → React build files
3. **SPA Routing**: All other routes → `index.html`

```go
// API routes
router.Group("/api/v1").Use(auth)
{
    // ... API handlers
}

// Static files
router.Static("/static", "./frontend/build/static")

// SPA routing
router.NoRoute(func(c *gin.Context) {
    c.File("./frontend/build/index.html")
})
```

## Deployment Flow

```
./deploy-k8s.sh
    ↓
1. Build Docker Images (frontend + backend)
    ├─ home-service:latest
    ├─ smart-observe-service:latest
    └─ mcp-query-service:latest
    ↓
2. Create Kubernetes Namespace
    └─ platform-services
    ↓
3. Deploy Services
    ├─ ConfigMaps (env vars)
    ├─ Deployments (pods)
    ├─ Services (NodePort)
    └─ PVC (for smart-observe DB)
    ↓
4. Wait for Pods Ready
    ↓
5. Access URLs
    ├─ http://localhost:30080 (home)
    ├─ http://localhost:30081 (smart-observe)
    └─ http://localhost:30082 (mcp-query)
```

## Access Patterns

### Browser Access (Frontend)

```bash
# Login page
http://localhost:30080/

# Service catalog
http://localhost:30080/services

# Smart Observe dashboard
http://localhost:30081/smart-observe

# Metrics onboarding
http://localhost:30081/metrics-onboarding
```

### API Access (Backend)

```bash
# Login API
curl -X POST http://localhost:30080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'

# Get metrics
curl http://localhost:30081/api/v1/metrics \
  -H "Authorization: Bearer <token>"

# Health check
curl http://localhost:30081/health
```

## Verification

### Test the Deployment

```bash
# Run automated tests
./test-deployment.sh

# Or manual verification
curl http://localhost:30080/                    # Should return HTML
curl http://localhost:30080/health              # Should return JSON
curl http://localhost:30081/api/v1/health       # Should return JSON
```

### Check Kubernetes

```bash
# View pods (should show 2 replicas per service)
kubectl get pods -n platform-services

# View services
kubectl get svc -n platform-services

# Check logs
kubectl logs -f deployment/smart-observe-service -n platform-services

# Shell into pod
kubectl exec -it <pod-name> -n platform-services -- sh
ls -la frontend/build/
```

### Inspect Docker Images

```bash
# List images
docker images | grep -E 'home-service|smart-observe|mcp-query'

# Inspect image contents
docker run --rm -it smart-observe-service:latest ls -la
docker run --rm -it smart-observe-service:latest ls -la frontend/build/

# Test image locally (before K8s)
docker run -p 8081:8081 smart-observe-service:latest
# Then open: http://localhost:8081
```

## Files Created

```
platform-service-v2/
├── deploy-k8s.sh                           # Main deployment script ⭐
├── cleanup-k8s.sh                          # Cleanup script
├── test-deployment.sh                      # Verification script
│
├── k8s/
│   ├── namespace.yaml                      # Namespace definition
│   ├── home-service.yaml                   # Home service deployment
│   ├── smart-observe-service.yaml          # Smart Observe deployment
│   ├── mcp-query-service.yaml              # MCP Query deployment
│   ├── README.md                           # Full documentation
│   ├── QUICKREF.md                         # Quick reference
│   ├── FRONTEND-BACKEND-INTEGRATION.md     # Integration details
│   └── DEPLOYMENT-SUMMARY.md               # This file
│
└── svcs/
    ├── home-service/
    │   └── Dockerfile                      # Multi-stage build (backend + frontend)
    ├── smart-observe-service/
    │   └── Dockerfile                      # Multi-stage build (backend + frontend)
    └── mcp-query-service/
        └── Dockerfile                      # Multi-stage build (backend + frontend)
```

## Quick Start

```bash
# 1. Deploy everything
cd platform-service-v2
./deploy-k8s.sh

# 2. Wait for pods (automatic in script)
kubectl get pods -n platform-services

# 3. Test deployment
./test-deployment.sh

# 4. Access in browser
open http://localhost:30080

# 5. Cleanup when done
./cleanup-k8s.sh
```

## Common Questions

### Q: Do I need to run `npm start` separately?
**A:** No! The frontend is built into the Docker image and served by the Go backend.

### Q: How do I update the frontend?
**A:** Rebuild the Docker image:
```bash
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .
kubectl rollout restart deployment/smart-observe-service -n platform-services
```

### Q: Can I scale just the backend?
**A:** No, frontend and backend scale together since they're in the same container:
```bash
kubectl scale deployment smart-observe-service --replicas=5 -n platform-services
```

### Q: Where are the React dev servers?
**A:** Not needed in production. The React app is built (`npm run build`) and served as static files.

### Q: What about CORS?
**A:** No CORS issues! Frontend and backend are on the same origin (same port).

### Q: How much disk space per service?
**A:**
- home-service: ~15MB (12MB binary + 3MB React build)
- smart-observe-service: ~58MB (54MB binary + 4MB React build)
- mcp-query-service: ~15MB (12MB binary + 3MB React build)

## Troubleshooting

### Frontend not loading?

```bash
# Check if files exist in pod
kubectl exec -it <pod-name> -n platform-services -- ls -la frontend/build/

# Check backend logs
kubectl logs -f deployment/smart-observe-service -n platform-services

# Verify route handling
kubectl exec -it <pod-name> -n platform-services -- cat main.go | grep -A 5 NoRoute
```

### API returning 404?

```bash
# Test health endpoint
curl http://localhost:30081/health

# Test API health
curl http://localhost:30081/api/v1/health

# Check route registration
kubectl logs deployment/smart-observe-service -n platform-services | grep "route"
```

## Summary

✅ **Complete Stack Deployment**
- Frontend: React production build
- Backend: Go API server
- Database: SQLite (smart-observe only)
- Deployment: Single container per service
- Access: One port per service
- Routing: Go serves both API and static files

🚀 **Ready to Deploy**
```bash
./deploy-k8s.sh
```

📝 **For More Details**
- Full docs: `k8s/README.md`
- Quick ref: `k8s/QUICKREF.md`
- Integration: `k8s/FRONTEND-BACKEND-INTEGRATION.md`
