# Migration Guide: platform-service → platform-service-v2

## Overview

This guide explains how to migrate from the monolithic `platform-service` to the microservices-based `platform-service-v2` architecture.

## Directory Structure Comparison

### Old Structure (Monolithic)
```
platform-service/
├── backend/
│   ├── main.go
│   ├── auth.go
│   ├── handlers.go
│   ├── syncer.go
│   ├── projects.go
│   └── mcp_handlers.go
└── frontend/
    └── src/
```

### New Structure (Microservices)
```
platform-service-v2/
├── svcs/
│   ├── home-service/              # Service catalog + Auth
│   │   ├── cmd/main.go
│   │   ├── internal/
│   │   │   ├── handlers/
│   │   │   ├── middleware/
│   │   │   └── models/
│   │   └── frontend/
│   ├── smart-observe-service/     # Metrics onboarding
│   │   ├── cmd/main.go
│   │   └── internal/
│   └── mcp-query-service/         # AI querying
│       ├── cmd/main.go
│       └── internal/
└── svcs/shared/                   # Shared libraries
```

## Code Migration Map

### 1. Authentication & Service Catalog

**From**: `platform-service/backend/auth.go`
**To**: `platform-service-v2/svcs/home-service/internal/handlers/auth.go`

**Changes**:
- Extracted into dedicated home-service
- JWT logic remains same
- Added service catalog endpoint

### 2. Metrics Management

**From**: 
- `platform-service/backend/handlers.go`
- `platform-service/backend/syncer.go`

**To**: `platform-service-v2/svcs/smart-observe-service/`

**Changes**:
- Moved all metrics CRUD operations
- Kept ConfigMap syncer logic
- Separated concerns

### 3. MCP Query

**From**: `platform-service/backend/mcp_handlers.go`
**To**: `platform-service-v2/svcs/mcp-query-service/`

**Changes**:
- Extracted into dedicated service
- Added Grafana integration
- Enhanced threshold monitoring

### 4. Frontend

**From**: `platform-service/frontend/`
**To**: 
- Service Catalog → `home-service/frontend/`
- Smart Observe UI → `smart-observe-service/frontend/`
- MCP Query UI → `mcp-query-service/frontend/`

## Migration Steps

### Step 1: Setup New Structure
```bash
cd /Users/abhgaurav/Development/Dev/observe-simple-helm
cd platform-service-v2
```

### Step 2: Copy Frontend Assets
```bash
# Copy service catalog components
cp -r ../platform-service/frontend/src/pages/ServiceCatalog* \
      svcs/home-service/frontend/src/pages/

cp -r ../platform-service/frontend/src/components/Header.js \
      svcs/home-service/frontend/src/components/
```

### Step 3: Migrate Backend Code

**Home Service**:
```bash
# Auth handlers already created in:
# svcs/home-service/internal/handlers/auth.go
```

**Smart Observe Service**:
```bash
# Copy metrics handlers
cp ../platform-service/backend/handlers.go \
   svcs/smart-observe-service/internal/handlers/metrics.go

# Copy syncer
cp ../platform-service/backend/syncer.go \
   svcs/smart-observe-service/internal/syncer/
```

**MCP Query Service**:
```bash
# Copy MCP handlers
cp ../platform-service/backend/mcp_handlers.go \
   svcs/mcp-query-service/internal/handlers/query.go
```

### Step 4: Update Import Paths

Update all imports from:
```go
// Old
import "main"
```

To:
```go
// New
import "github.com/yourorg/platform-service-v2/svcs/home-service/internal/handlers"
```

### Step 5: Update API Base URLs

**Frontend changes**:
```javascript
// Old
const API_BASE_URL = 'http://localhost:8080';

// New
const HOME_API = 'http://localhost:8080';
const SMART_OBSERVE_API = 'http://localhost:8081';
const MCP_API = 'http://localhost:8082';
```

### Step 6: Update Docker Compose

Already done in `platform-service-v2/docker-compose.yml`

### Step 7: Test Migration

```bash
# Start all services
docker-compose up --build

# Test endpoints
curl http://localhost:8080/health  # Home Service
curl http://localhost:8081/health  # Smart Observe
curl http://localhost:8082/health  # MCP Query
```

## Database Migration

### SQLite → PostgreSQL (Recommended for Production)

```sql
-- Create databases for each service
CREATE DATABASE home_service;
CREATE DATABASE smart_observe_service;
CREATE DATABASE mcp_query_service;

-- Migrate data
-- Use existing migration scripts or tools like pgloader
```

## Configuration Changes

### Environment Variables

**Old (Monolithic)**:
```bash
PORT=8080
JWT_SECRET=secret
```

**New (Microservices)**:
```bash
# Home Service
HOME_SERVICE_PORT=8080
HOME_SERVICE_JWT_SECRET=secret

# Smart Observe
SMART_OBSERVE_PORT=8081
SMART_OBSERVE_DB_URL=postgresql://...

# MCP Query
MCP_SERVICE_PORT=8082
MCP_PROMETHEUS_URL=http://prometheus:9090
```

## API Changes

### Authentication

**Old**: Single login endpoint
```
POST /api/v1/auth/login
```

**New**: Centralized in home-service
```
POST http://localhost:8080/api/v1/auth/login
```

All other services validate JWT tokens.

### Metrics API

**Old**:
```
POST http://localhost:8080/api/v1/metrics
```

**New**:
```
POST http://localhost:8081/api/v1/metrics
```

### MCP Query API

**Old**:
```
POST http://localhost:8080/api/v1/mcp/query
```

**New**:
```
POST http://localhost:8082/api/v1/mcp/query
```

## Rollback Plan

If issues occur, you can quickly rollback:

```bash
# Stop new services
cd platform-service-v2
docker-compose down

# Start old monolith
cd ../platform-service
docker-compose up
```

## Benefits of Migration

1. **Independent Scaling**: Scale services based on load
2. **Isolated Deployments**: Deploy services independently
3. **Technology Freedom**: Use different tech per service
4. **Better Organization**: Clear separation of concerns
5. **Team Autonomy**: Teams can own specific services

## Next Steps

1. ✅ Complete code migration
2. ✅ Update tests
3. ✅ Setup CI/CD pipelines
4. ✅ Deploy to development
5. ✅ Monitor and optimize
6. ✅ Deploy to production

## Support

For questions or issues during migration, contact the platform team.
