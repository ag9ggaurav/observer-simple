# Platform Services Architecture

## Overview

The Platform Services is a microservices-based observability platform built on Kubernetes, OpenTelemetry, Prometheus, and Grafana.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Users / Clients                       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    Kubernetes Ingress                        │
│                   (LoadBalancer/NodePort)                    │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
        ▼              ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Home Service │ │Smart Observe │ │  MCP Query   │
│  (Port 8080) │ │  (Port 8081) │ │  (Port 8082) │
│              │ │              │ │              │
│ - Frontend   │ │ - Metrics    │ │ - AI Query   │
│ - Auth       │ │ - Onboarding │ │ - Thresholds │
│ - Service    │ │ - Cost Calc  │ │ - Monitoring │
│   Catalog    │ │ - K8s Syncer │ │              │
└──────┬───────┘ └───────┬──────┘ └──────┬───────┘
       │                 │                │
       │                 ▼                ▼
       │        ┌─────────────────────────────┐
       │        │   OTel Gateway Service      │
       │        │   - Filter Metrics          │
       │        │   - Auth Check              │
       │        │   - Rate Limiting           │
       │        └──────────┬──────────────────┘
       │                   │
       ▼                   ▼
┌──────────────┐    ┌──────────────┐
│  SQLite DB   │    │  Prometheus  │
│  - Users     │    │  - Metrics   │
│  - Metrics   │    │  - Storage   │
│  - Projects  │    │              │
└──────────────┘    └──────┬───────┘
                           │
                           ▼
                    ┌──────────────┐
                    │   Grafana    │
                    │  - Dashboards│
                    │  - Alerts    │
                    └──────────────┘
```

## Microservices

### 1. Home Service
**Responsibility**: Service catalog, user authentication, main UI

**Endpoints**:
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/services` - List available services
- `GET /` - Serve React frontend

**Technology Stack**:
- Backend: Go + Gin
- Frontend: React
- Database: None (stateless)

### 2. Smart Observe Service
**Responsibility**: Metrics onboarding, cost estimation, K8s ConfigMap synchronization

**Endpoints**:
- `GET /api/v1/metrics` - List metrics
- `POST /api/v1/metrics` - Create metric
- `PUT /api/v1/metrics/:id` - Update metric
- `DELETE /api/v1/metrics/:id` - Delete metric
- `POST /api/v1/metrics/:id/approve` - Approve metric
- `POST /api/v1/sync` - Trigger ConfigMap sync

**Technology Stack**:
- Backend: Go + Gin
- Database: SQLite (or PostgreSQL in production)
- K8s Client: client-go

### 3. MCP Query Service
**Responsibility**: AI-powered metrics querying, threshold monitoring, alerting

**Endpoints**:
- `POST /api/v1/mcp/query` - Natural language query
- `POST /api/v1/mcp/threshold` - Add threshold
- `GET /api/v1/mcp/thresholds` - List thresholds
- `POST /api/v1/mcp/check` - Check metric value

**Technology Stack**:
- Backend: Go + Gin
- Prometheus Client: API client
- Grafana Integration: API client

## Shared Libraries

### `/svcs/shared/common`
- Logging utilities
- Error handling
- Configuration management

### `/svcs/shared/middleware`
- Authentication middleware
- CORS middleware
- Request logging

### `/svcs/shared/database`
- Database connection pool
- Migration utilities
- Common models

### `/svcs/shared/proto`
- Protocol buffer definitions for inter-service communication
- gRPC service definitions (future)

## Communication Patterns

### Synchronous (HTTP/REST)
- Frontend → Home Service → API
- Services → Prometheus
- Services → Grafana

### Asynchronous (Future)
- Event-driven updates via message queue
- gRPC for inter-service communication

## Data Flow

### Metrics Onboarding Flow
```
User → Home Service → Smart Observe Service → SQLite DB
                                            ↓
                                    K8s ConfigMap Syncer
                                            ↓
                                    OTel Gateway Config
```

### Query Flow
```
User → MCP Query Service → Natural Language Parser
                                ↓
                           PromQL Generator
                                ↓
                           Prometheus API
                                ↓
                           Results Formatter
                                ↓
                              User
```

## Security

### Authentication
- JWT tokens issued by Home Service
- Tokens validated by each microservice
- Token expiration: 24 hours

### Authorization
- Role-based access control (future)
- Service-level permissions

### Inter-Service Communication
- mTLS for production (future)
- API keys for service-to-service auth

## Scalability

### Horizontal Scaling
- Each service can scale independently
- Kubernetes HPA configured for auto-scaling
- Stateless services (session in JWT)

### Database Scaling
- SQLite for development
- PostgreSQL for production
- Read replicas for queries

## Monitoring & Observability

### Metrics
- Each service exposes `/metrics` endpoint
- Prometheus scrapes metrics
- Grafana dashboards for visualization

### Logging
- Structured logging (JSON format)
- Centralized logging (future: Loki/ELK)

### Tracing
- OpenTelemetry tracing (future)
- Jaeger backend (future)

## Deployment

### Development
- Docker Compose for local development
- Hot reload enabled

### Production
- Kubernetes deployment
- Helm charts for packaging
- GitOps with ArgoCD (future)
