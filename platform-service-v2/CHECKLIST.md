# Migration Checklist

Use this checklist to track your progress in completing the microservices migration.

## ✅ Completed Tasks

- [x] Create microservices directory structure
- [x] Create home-service with auth and service catalog
- [x] Create smart-observe-service with metrics and syncing
- [x] Create mcp-query-service with AI querying
- [x] Initialize Go modules for all services
- [x] Install dependencies for all services
- [x] Create Dockerfiles for all services
- [x] Create Docker Compose configuration
- [x] Create Makefile for build automation
- [x] Copy backend handlers to appropriate services
- [x] Copy middleware to all services
- [x] Copy database models
- [x] Copy ConfigMap syncer
- [x] Write documentation (README, architecture, migration guide)

## 🔄 In Progress Tasks

- [ ] Update import paths in Go files
  - [ ] home-service/internal/handlers/auth.go
  - [ ] home-service/internal/handlers/services.go
  - [ ] home-service/internal/middleware/auth.go
  - [ ] smart-observe-service/internal/handlers/metrics.go
  - [ ] smart-observe-service/internal/handlers/projects.go
  - [ ] smart-observe-service/internal/syncer/syncer.go
  - [ ] smart-observe-service/internal/middleware/auth.go
  - [ ] smart-observe-service/internal/models/database.go
  - [ ] mcp-query-service/internal/handlers/query.go
  - [ ] mcp-query-service/internal/middleware/auth.go

## ⏳ Pending Tasks

### Frontend Migration
- [ ] Copy ServiceCatalog page to home-service
- [ ] Copy LoginPage to home-service
- [ ] Copy SmartObserve pages to smart-observe-service
- [ ] Copy MetricsOnboarding to smart-observe-service
- [ ] Copy MetricsList to smart-observe-service
- [ ] Copy McpQuery page to mcp-query-service
- [ ] Update API endpoints in frontend to point to correct services
- [ ] Create nginx configs for each frontend
- [ ] Update package.json for each frontend

### Build & Test
- [ ] Run `make build` successfully
- [ ] Test home-service individually
- [ ] Test smart-observe-service individually
- [ ] Test mcp-query-service individually
- [ ] Test with docker-compose
- [ ] Verify health endpoints
- [ ] Test authentication flow
- [ ] Test metrics CRUD operations
- [ ] Test ConfigMap syncing
- [ ] Test MCP query functionality

### Deployment
- [ ] Create Kubernetes manifests for home-service
- [ ] Create Kubernetes manifests for smart-observe-service
- [ ] Create Kubernetes manifests for mcp-query-service
- [ ] Update Helm chart to include new services
- [ ] Create service mesh configuration (optional)
- [ ] Set up ingress routing
- [ ] Configure environment variables
- [ ] Test in Kubernetes cluster
- [ ] Set up monitoring and logging
- [ ] Create CI/CD pipelines

### Documentation
- [ ] Update main README with new architecture
- [ ] Document API endpoints for each service
- [ ] Create developer onboarding guide
- [ ] Document environment variables
- [ ] Add troubleshooting guide
- [ ] Create runbooks for operations

## 📊 Progress Tracking

**Completed**: 14 tasks  
**In Progress**: 10 tasks  
**Pending**: 31 tasks  
**Total**: 55 tasks  
**Progress**: 25% complete

## 🎯 Next Immediate Actions

1. **Update Import Paths** (highest priority)
   ```bash
   # Find all files with old imports
   grep -r '"main' platform-service-v2/svcs/*/internal/
   
   # Update each file to use new module path
   # Example: "main" → "github.com/yourusername/observe-platform/svcs/smart-observe-service/internal/models"
   ```

2. **Test Build**
   ```bash
   cd platform-service-v2
   make build
   ```

3. **Copy Frontend Code**
   ```bash
   # Organize frontend files into service-specific directories
   # Update API calls to use new service ports
   ```

4. **Run Services**
   ```bash
   docker-compose up
   # Or individually:
   cd svcs/home-service && go run cmd/main.go
   ```

## 📝 Notes

- **Module Paths**: Using `github.com/yourusername/observe-platform/svcs/<service>`
- **Ports**: Home=8080, Smart Observe=8081, MCP Query=8082
- **Database**: Each service currently uses SQLite (will migrate to PostgreSQL later)
- **Authentication**: JWT-based, shared secret across services
- **Config Sync**: Smart Observe service runs background syncer every 30s

## 🐛 Known Issues

- [ ] Import paths need updating (compile warnings expected)
- [ ] Frontend not yet integrated with new services
- [ ] No integration tests yet
- [ ] No Kubernetes manifests for new services

## ✨ Future Enhancements

- [ ] Add service-to-service authentication
- [ ] Implement distributed tracing
- [ ] Add API gateway
- [ ] Set up service mesh (Istio/Linkerd)
- [ ] Migrate to PostgreSQL
- [ ] Add Redis for caching
- [ ] Implement event-driven architecture
- [ ] Add GraphQL gateway (optional)

---

**Last Updated**: $(date)  
**Migration Status**: Backend Structure Complete, Import Updates Needed
