# Platform Services v2 - Kubernetes Deployment

## Quick Answer: YES - Both Frontend and Backend are Deployed! ✅

Each service contains:
- ✅ **React Frontend** (production build)
- ✅ **Go Backend API** (compiled binary)
- ✅ **Single Container** (both served from same port)

## 🚀 Quick Start

```bash
cd platform-service-v2

# Deploy everything
./deploy-k8s.sh

# Access services in your browser
# - Home Service: http://localhost:30080
# - Smart Observe: http://localhost:30081
# - MCP Query: http://localhost:30082

# Test deployment
./test-deployment.sh

# Cleanup
./cleanup-k8s.sh
```

## 📋 What Gets Deployed

| Service | Port | What's Included | Size |
|---------|------|-----------------|------|
| home-service | 30080 | Go API + React Login UI | ~15 MB |
| smart-observe-service | 30081 | Go API + React Dashboard + SQLite | ~58 MB |
| mcp-query-service | 30082 | Go API + React Query UI | ~15 MB |

Each service is a **complete application** with:
- Frontend React SPA (production build)
- Backend REST API
- Health checks
- 2 replicas for HA

## 🎯 How It Works

### Multi-Stage Docker Build

Each Dockerfile:
1. Builds Go backend → binary
2. Builds React frontend → production files
3. Combines both in final Alpine image

### Backend Serves Frontend

The Go backend (Gin) serves:
- `/api/v1/*` → API endpoints (JSON)
- `/static/*` → React bundles (JS/CSS)
- `/*` → index.html (SPA routing)

No separate nginx or frontend container needed!

## 📁 Project Structure

```
platform-service-v2/
├── deploy-k8s.sh              # 🌟 Main deployment script
├── cleanup-k8s.sh             # Cleanup script
├── test-deployment.sh         # Verification script
│
├── k8s/                       # Kubernetes manifests
│   ├── namespace.yaml
│   ├── home-service.yaml
│   ├── smart-observe-service.yaml
│   ├── mcp-query-service.yaml
│   │
│   ├── README.md              # Full documentation
│   ├── QUICKREF.md            # Quick reference
│   ├── DEPLOYMENT-SUMMARY.md  # Deployment details
│   ├── FRONTEND-BACKEND-INTEGRATION.md
│   └── ARCHITECTURE-DIAGRAM.md
│
└── svcs/
    ├── home-service/
    │   ├── backend/           # Go source
    │   ├── frontend/          # React source
    │   └── Dockerfile         # Multi-stage build
    │
    ├── smart-observe-service/
    │   ├── backend/
    │   ├── frontend/
    │   └── Dockerfile
    │
    └── mcp-query-service/
        ├── backend/
        ├── frontend/
        └── Dockerfile
```

## 📚 Documentation

- **[k8s/README.md](k8s/README.md)** - Complete deployment guide
- **[k8s/QUICKREF.md](k8s/QUICKREF.md)** - Quick command reference
- **[k8s/DEPLOYMENT-SUMMARY.md](k8s/DEPLOYMENT-SUMMARY.md)** - Detailed summary
- **[k8s/FRONTEND-BACKEND-INTEGRATION.md](k8s/FRONTEND-BACKEND-INTEGRATION.md)** - How frontend/backend work together
- **[k8s/ARCHITECTURE-DIAGRAM.md](k8s/ARCHITECTURE-DIAGRAM.md)** - Visual architecture

## 🔧 Prerequisites

- **Kubernetes Cluster**: Docker Desktop, Minikube, or Kind
- **kubectl**: Configured and working
- **Docker**: For building images

## 📊 Verification

After deployment, verify with:

```bash
# Automated tests
./test-deployment.sh

# Manual checks
curl http://localhost:30080/              # Should return HTML
curl http://localhost:30080/health        # Should return JSON

# Kubernetes checks
kubectl get pods -n platform-services
kubectl get svc -n platform-services
kubectl logs -f deployment/smart-observe-service -n platform-services
```

## 🌐 Access URLs

Once deployed:

```
Home Service (Login & Catalog)
→ http://localhost:30080

Smart Observe (Metrics Dashboard)
→ http://localhost:30081

MCP Query (Query Interface)
→ http://localhost:30082
```

Each URL provides the complete application - UI and API!

## 🔄 Update Workflow

### Update Frontend

```bash
# Make changes to frontend
vim svcs/smart-observe-service/frontend/src/pages/SmartObserve.js

# Rebuild and redeploy
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .
kubectl rollout restart deployment/smart-observe-service -n platform-services
```

### Update Backend

```bash
# Make changes to backend
vim svcs/smart-observe-service/backend/handlers/metrics.go

# Rebuild and redeploy (same command)
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .
kubectl rollout restart deployment/smart-observe-service -n platform-services
```

## 🎨 Features

- ✅ **Complete Stack**: Frontend + Backend in one container
- ✅ **High Availability**: 2 replicas per service
- ✅ **Health Checks**: Liveness and readiness probes
- ✅ **Persistence**: PVC for smart-observe database
- ✅ **Auto-restart**: Kubernetes manages pod lifecycle
- ✅ **Resource Limits**: CPU and memory constraints
- ✅ **ConfigMaps**: Environment configuration
- ✅ **NodePort**: Easy local access

## 🐛 Troubleshooting

### Pods not starting?
```bash
kubectl describe pod <pod-name> -n platform-services
kubectl logs <pod-name> -n platform-services
```

### Frontend not loading?
```bash
# Check if files exist in container
kubectl exec -it <pod-name> -n platform-services -- ls -la frontend/build/

# Check Go is serving files
kubectl logs deployment/smart-observe-service -n platform-services | grep "static"
```

### API not working?
```bash
# Test health endpoint
curl http://localhost:30081/health

# Check authentication
curl -X POST http://localhost:30080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'
```

## 📦 What's in Each Docker Image?

```
smart-observe-service:latest (58 MB)
├── /root/smart-observe-service    (54 MB Go binary)
└── /root/frontend/build/           (4 MB React build)
    ├── index.html
    └── static/
        ├── js/main.*.js
        └── css/main.*.css
```

## 🔐 Security Notes

- Change `JWT_SECRET` in ConfigMaps for production
- Use Kubernetes Secrets instead of ConfigMaps for sensitive data
- Enable RBAC and Network Policies
- Use private image registry for production

## 🚀 Next Steps

1. **Try it**: `./deploy-k8s.sh`
2. **Access**: Open http://localhost:30080
3. **Explore**: Check all the documentation in `k8s/`
4. **Customize**: Modify replicas, resources, etc.
5. **Scale**: `kubectl scale deployment smart-observe-service --replicas=5 -n platform-services`

## 💡 Key Insight

**One Container = Frontend + Backend**

No need for:
- ❌ Separate frontend deployment
- ❌ nginx containers
- ❌ npm start dev servers
- ❌ Complex CORS setup
- ❌ Multiple ports per service

Just deploy and access! 🎉

---

**Questions?** Check the detailed docs in the `k8s/` directory!
