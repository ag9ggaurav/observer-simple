# Platform Service v2 - Updated Structure

## 📁 New Directory Structure

Each service now has a clean separation of **backend** and **frontend**:

```
platform-service-v2/
├── bin/                                    # Compiled binaries
│   ├── home-service
│   ├── smart-observe-service
│   └── mcp-query-service
├── svcs/
│   ├── home-service/
│   │   ├── backend/                        # ✨ Backend code
│   │   │   ├── main.go                     # Entry point
│   │   │   ├── handlers/                   # HTTP handlers
│   │   │   │   ├── auth.go
│   │   │   │   └── services.go
│   │   │   ├── middleware/                 # Middleware
│   │   │   │   └── auth.go
│   │   │   └── models/                     # Data models (empty for now)
│   │   ├── frontend/                       # ✨ Frontend React app
│   │   │   ├── package.json                # Dependencies
│   │   │   ├── public/
│   │   │   │   └── index.html
│   │   │   └── src/
│   │   │       ├── App.js                  # Main app component
│   │   │       ├── index.js                # Entry point
│   │   │       ├── index.css
│   │   │       ├── api.js                  # API client
│   │   │       ├── components/
│   │   │       │   └── Header.js
│   │   │       └── pages/
│   │   │           ├── LoginPage.js
│   │   │           ├── ServiceCatalog.js
│   │   │           └── ServiceCatalog.css
│   │   ├── Dockerfile                      # Container config
│   │   ├── go.mod                          # Go dependencies
│   │   └── go.sum
│   │
│   ├── smart-observe-service/
│   │   ├── backend/                        # ✨ Backend code
│   │   │   ├── main.go                     # Entry point
│   │   │   ├── handlers/                   # HTTP handlers
│   │   │   │   ├── metrics.go
│   │   │   │   └── projects.go
│   │   │   ├── middleware/                 # Middleware
│   │   │   │   └── auth.go
│   │   │   ├── models/                     # Data models
│   │   │   │   └── database.go
│   │   │   └── syncer/                     # ConfigMap syncer
│   │   │       └── syncer.go
│   │   ├── frontend/                       # ✨ Frontend React app
│   │   │   ├── package.json                # Dependencies (port 3001)
│   │   │   ├── public/
│   │   │   │   └── index.html
│   │   │   └── src/
│   │   │       ├── App.js                  # Main app component
│   │   │       ├── index.js
│   │   │       ├── index.css
│   │   │       ├── api.js                  # API client
│   │   │       ├── components/
│   │   │       │   └── Header.js
│   │   │       └── pages/
│   │   │           ├── SmartObserve.js
│   │   │           ├── SmartObserve.css
│   │   │           ├── MetricsOnboarding.js
│   │   │           ├── MetricsList.js
│   │   │           ├── ProjectOnboarding.js
│   │   │           └── ProjectOnboarding.css
│   │   ├── Dockerfile
│   │   ├── go.mod
│   │   └── go.sum
│   │
│   ├── mcp-query-service/
│   │   ├── backend/                        # ✨ Backend code
│   │   │   ├── main.go                     # Entry point
│   │   │   ├── handlers/                   # HTTP handlers
│   │   │   │   └── query.go
│   │   │   ├── middleware/                 # Middleware
│   │   │   │   └── auth.go
│   │   │   └── models/                     # Data models (empty for now)
│   │   ├── frontend/                       # ✨ Frontend React app
│   │   │   ├── package.json                # Dependencies (port 3002)
│   │   │   ├── public/
│   │   │   │   └── index.html
│   │   │   └── src/
│   │   │       ├── App.js                  # Main app component
│   │   │       ├── index.js
│   │   │       ├── index.css
│   │   │       ├── api.js                  # API client
│   │   │       ├── components/
│   │   │       │   └── Header.js
│   │   │       └── pages/
│   │   │           ├── McpQuery.js
│   │   │           └── McpQuery.css
│   │   ├── Dockerfile
│   │   ├── go.mod
│   │   └── go.sum
│   │
│   └── shared/                             # Shared utilities (future)
│       ├── config/
│       ├── models/
│       └── utils/
│
├── Makefile                                # Build automation
├── docker-compose.yml                      # Multi-service orchestration
├── go.mod                                  # Root module
├── README.md
└── docs/
    ├── architecture.md
    └── MIGRATION.md
```

## ✨ Key Changes

### Before (Old Structure):
```
service/
├── cmd/
│   └── main.go
├── internal/
│   ├── handlers/
│   ├── middleware/
│   └── models/
```

### After (New Structure):
```
service/
├── backend/                    # ✨ All backend code here
│   ├── main.go
│   ├── handlers/
│   ├── middleware/
│   └── models/
└── frontend/                   # ✨ All frontend code here
    ├── package.json
    ├── public/
    └── src/
```

## 🎯 Benefits

1. **Clear Separation**: Backend and frontend are at the same level
2. **Easier Navigation**: No nested `cmd` or `internal` directories
3. **Consistent**: All 3 services follow the same pattern
4. **Intuitive**: New developers immediately understand the structure
5. **Scalable**: Easy to add more backend packages or frontend components

## 🔧 Updated Build Commands

### Backend Build
```bash
# Individual services
cd svcs/home-service && go build -o ../../bin/home-service ./backend
cd svcs/smart-observe-service && go build -o ../../bin/smart-observe-service ./backend
cd svcs/mcp-query-service && go build -o ../../bin/mcp-query-service ./backend

# Or use Makefile
make build-home-service
make build-smart-observe-service
make build-mcp-query-service

# Build all
make build
```

### Frontend Build
```bash
# Individual services
cd svcs/home-service/frontend && npm install && npm run build
cd svcs/smart-observe-service/frontend && npm install && npm run build
cd svcs/mcp-query-service/frontend && npm install && npm run build
```

### Run Development
```bash
# Backend (separate terminals)
cd svcs/home-service/backend && go run main.go
cd svcs/smart-observe-service/backend && go run main.go
cd svcs/mcp-query-service/backend && go run main.go

# Frontend (separate terminals)
cd svcs/home-service/frontend && npm start          # Port 3000
cd svcs/smart-observe-service/frontend && npm start # Port 3001
cd svcs/mcp-query-service/frontend && npm start     # Port 3002
```

## 📊 Service Ports

| Service | Backend | Frontend |
|---------|---------|----------|
| Home Service | 8080 | 3000 |
| Smart Observe | 8081 | 3001 |
| MCP Query | 8082 | 3002 |

## 🚀 Import Paths Updated

All import paths now use `backend/` instead of `internal/`:

```go
// Before
import "github.com/yourusername/observe-platform/svcs/home-service/internal/handlers"

// After
import "github.com/yourusername/observe-platform/svcs/home-service/backend/handlers"
```

## ✅ Verification

Run this to verify the structure:
```bash
cd platform-service-v2/svcs
find home-service smart-observe-service mcp-query-service -type d -maxdepth 2 | sort
```

Expected output:
```
home-service
home-service/backend
home-service/frontend
mcp-query-service
mcp-query-service/backend
mcp-query-service/frontend
smart-observe-service
smart-observe-service/backend
smart-observe-service/frontend
```

## 🎉 Status

- ✅ home-service: **BUILDS SUCCESSFULLY**
- ⏳ smart-observe-service: Needs model type extraction (next step)
- ⏳ mcp-query-service: Pending similar fixes

---

**Structure Updated**: $(date)
**All services now have clean backend/ and frontend/ separation!**
