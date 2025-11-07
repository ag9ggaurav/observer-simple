# Deployment Architecture Diagram

## Single Container Per Service

```
┌─────────────────────────────────────────────────────────────────┐
│                    Kubernetes Cluster                            │
│  Namespace: platform-services                                    │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Pod: home-service-xyz                                     │  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │  Container: home-service:latest                      │  │  │
│  │  │  ┌───────────────────────────────────────────────┐  │  │  │
│  │  │  │  Process: ./home-service (Go Binary)          │  │  │  │
│  │  │  │  ┌─────────────────────────────────────────┐  │  │  │  │
│  │  │  │  │  Gin Router                              │  │  │  │  │
│  │  │  │  │  ┌────────────────┬──────────────────┐  │  │  │  │  │
│  │  │  │  │  │  /api/v1/*     │  /* (catch-all)  │  │  │  │  │  │
│  │  │  │  │  │  Go Handlers   │  index.html      │  │  │  │  │  │
│  │  │  │  │  │  (JSON API)    │  (React SPA)     │  │  │  │  │  │
│  │  │  │  │  └────────────────┴──────────────────┘  │  │  │  │  │
│  │  │  │  │  │                                       │  │  │  │  │
│  │  │  │  │  │  /static/* → frontend/build/static  │  │  │  │  │
│  │  │  │  │  └─────────────────────────────────────┘  │  │  │  │
│  │  │  │  └───────────────────────────────────────────┘  │  │  │
│  │  │  │                                                  │  │  │
│  │  │  │  Filesystem:                                    │  │  │
│  │  │  │  /root/home-service          (12 MB)           │  │  │
│  │  │  │  /root/frontend/build/                         │  │  │
│  │  │  │    ├── index.html                              │  │  │
│  │  │  │    └── static/                                 │  │  │
│  │  │  │        ├── js/main.*.js       (React)          │  │  │
│  │  │  │        └── css/main.*.css     (Styles)         │  │  │
│  │  │  └──────────────────────────────────────────────┘  │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  │  Port: 8080                                               │  │
│  └───────────────────────────────────────────────────────────┘  │
│  ↓                                                               │
│  Service: home-service (NodePort 30080)                         │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Pod: smart-observe-service-abc                           │  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │  Container: smart-observe-service:latest            │  │  │
│  │  │  ┌───────────────────────────────────────────────┐  │  │  │
│  │  │  │  Process: ./smart-observe-service             │  │  │  │
│  │  │  │  ┌─────────────────────────────────────────┐  │  │  │  │
│  │  │  │  │  Gin Router + SQLite DB                  │  │  │  │  │
│  │  │  │  │  ┌────────────────┬──────────────────┐  │  │  │  │  │
│  │  │  │  │  │  /api/v1/*     │  /* (catch-all)  │  │  │  │  │  │
│  │  │  │  │  │  Go Handlers   │  index.html      │  │  │  │  │  │
│  │  │  │  │  │  (JSON API)    │  (React SPA)     │  │  │  │  │  │
│  │  │  │  │  └────────────────┴──────────────────┘  │  │  │  │  │
│  │  │  │  │                                          │  │  │  │  │
│  │  │  │  │  Database: /data/smart-observe.db       │  │  │  │  │
│  │  │  │  │  (PersistentVolume)                      │  │  │  │  │
│  │  │  │  └─────────────────────────────────────────┘  │  │  │  │
│  │  │  │                                                  │  │  │
│  │  │  │  Filesystem:                                    │  │  │
│  │  │  │  /root/smart-observe-service  (54 MB)          │  │  │
│  │  │  │  /root/frontend/build/        (React)          │  │  │
│  │  │  │  /data/smart-observe.db       (SQLite)         │  │  │
│  │  │  └──────────────────────────────────────────────┘  │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  │  Port: 8081                                               │  │
│  └───────────────────────────────────────────────────────────┘  │
│  ↓                                                               │
│  Service: smart-observe-service (NodePort 30081)                │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Pod: mcp-query-service-def                               │  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │  Container: mcp-query-service:latest                │  │  │
│  │  │  ┌───────────────────────────────────────────────┐  │  │  │
│  │  │  │  Process: ./mcp-query-service                 │  │  │  │
│  │  │  │  ┌─────────────────────────────────────────┐  │  │  │  │
│  │  │  │  │  Gin Router                              │  │  │  │  │
│  │  │  │  │  ┌────────────────┬──────────────────┐  │  │  │  │  │
│  │  │  │  │  │  /api/v1/*     │  /* (catch-all)  │  │  │  │  │  │
│  │  │  │  │  │  Go Handlers   │  index.html      │  │  │  │  │  │
│  │  │  │  │  │  (JSON API)    │  (React SPA)     │  │  │  │  │  │
│  │  │  │  │  └────────────────┴──────────────────┘  │  │  │  │  │
│  │  │  │  └─────────────────────────────────────────┘  │  │  │  │
│  │  │  │                                                  │  │  │
│  │  │  │  Filesystem:                                    │  │  │
│  │  │  │  /root/mcp-query-service     (12 MB)           │  │  │
│  │  │  │  /root/frontend/build/       (React)           │  │  │
│  │  │  └──────────────────────────────────────────────┘  │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  │  Port: 8082                                               │  │
│  └───────────────────────────────────────────────────────────┘  │
│  ↓                                                               │
│  Service: mcp-query-service (NodePort 30082)                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                   ┌──────────────────────┐
                   │   External Access    │
                   │  (from your browser) │
                   └──────────────────────┘
                              ↓
        ┌────────────────────┬────────────────────┬─────────────────┐
        │                    │                    │                 │
    Port 30080           Port 30081           Port 30082
        │                    │                    │
   http://localhost:30080    http://localhost:30081    http://localhost:30082
        │                    │                    │
    ┌───▼───┐            ┌───▼───┐           ┌───▼───┐
    │ Login │            │ Metrics│           │ Query │
    │  Page │            │   UI   │           │   UI  │
    └───────┘            └───────┘           └───────┘
```

## Request Flow Example

### Browser → Frontend (HTML)

```
User: http://localhost:30081/smart-observe

┌─────────┐    GET /smart-observe     ┌─────────────────┐
│ Browser │ ────────────────────────> │  Gin Router     │
└─────────┘                            └─────────────────┘
                                                │
                                       NoRoute handler
                                       (catch all non-API)
                                                │
                                                ▼
                                    ┌───────────────────────┐
                                    │ c.File("index.html")  │
                                    └───────────────────────┘
                                                │
┌─────────┐    HTML (React App)                │
│ Browser │ <───────────────────────────────────┘
└─────────┘
```

### Browser → Backend (API)

```
User: POST http://localhost:30081/api/v1/metrics

┌─────────┐    POST /api/v1/metrics   ┌─────────────────┐
│ Browser │ ────────────────────────> │  Gin Router     │
└─────────┘                            └─────────────────┘
                                                │
                                       /api/v1 route group
                                                │
                                       Auth middleware
                                                │
                                       Metrics handler
                                                │
                                                ▼
                                    ┌───────────────────────┐
                                    │  handlers.CreateMetric│
                                    │  → SQLite DB          │
                                    └───────────────────────┘
                                                │
┌─────────┐    JSON Response                   │
│ Browser │ <───────────────────────────────────┘
└─────────┘
```

## Build Process

```
./deploy-k8s.sh
       │
       ▼
┌──────────────────────────────────────────────────────────────┐
│  Docker Build: smart-observe-service                         │
│                                                               │
│  Stage 1: backend-builder                                    │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ FROM golang:1.21-alpine                                │  │
│  │ COPY svcs/smart-observe-service/backend ./backend      │  │
│  │ RUN go build -o smart-observe-service ./backend        │  │
│  └────────────────────────────────────────────────────────┘  │
│                         │                                     │
│                         │ Artifact: smart-observe-service     │
│                         │ (54 MB binary)                      │
│                         ▼                                     │
│  Stage 2: frontend-builder                                   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ FROM node:18-alpine                                    │  │
│  │ COPY svcs/smart-observe-service/frontend ./            │  │
│  │ RUN npm ci && npm run build                            │  │
│  └────────────────────────────────────────────────────────┘  │
│                         │                                     │
│                         │ Artifact: frontend/build/           │
│                         │ (4 MB React production build)       │
│                         ▼                                     │
│  Stage 3: final                                              │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ FROM alpine:latest                                     │  │
│  │ COPY --from=backend-builder .../smart-observe-service │  │
│  │ COPY --from=frontend-builder .../build ./frontend/build│ │
│  │ CMD ["./smart-observe-service"]                        │  │
│  └────────────────────────────────────────────────────────┘  │
│                         │                                     │
│                         ▼                                     │
│                  smart-observe-service:latest                │
│                  (58 MB total)                               │
└──────────────────────────────────────────────────────────────┘
                         │
                         ▼
             Kubernetes Deployment
                         │
                         ▼
                    2 Replicas
              (High Availability)
```

## Summary

### ✅ What You Get

| Component | Included | How |
|-----------|----------|-----|
| React Frontend | ✅ Yes | Built into Docker image |
| Go Backend | ✅ Yes | Compiled binary in image |
| Static Files | ✅ Yes | Served by Go backend |
| API Endpoints | ✅ Yes | Gin router handlers |
| Database | ✅ Yes | SQLite with PVC (smart-observe only) |
| Health Checks | ✅ Yes | Kubernetes probes |
| Auto-scaling | ✅ Yes | Via replicas |

### ❌ What You Don't Need

| Component | Needed? | Why Not |
|-----------|---------|---------|
| Separate Frontend Server | ❌ No | Backend serves static files |
| nginx Container | ❌ No | Go serves frontend |
| npm start (dev server) | ❌ No | Production build used |
| Separate Deployment | ❌ No | Single container |
| CORS Configuration | ❌ No | Same origin |

### 🚀 One Command Deployment

```bash
./deploy-k8s.sh
```

This single command:
1. Builds frontend (npm run build) ✅
2. Builds backend (go build) ✅
3. Combines into Docker image ✅
4. Deploys to Kubernetes ✅
5. Exposes on NodePort ✅
6. Configures health checks ✅
7. Sets up persistence ✅
8. Waits for ready state ✅

### 🌐 Access

Open your browser to:
- http://localhost:30080 → Complete home service (UI + API)
- http://localhost:30081 → Complete smart-observe service (UI + API)
- http://localhost:30082 → Complete mcp-query service (UI + API)

Each URL gives you the **full application** - no need for multiple URLs or ports!
