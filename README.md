# Custom Metrics Infrastructure Platform

A comprehensive metrics infrastructure solution with conditional Prometheus/Grafana deployment and a metrics onboarding platform with cost estimation.

## 🏗️ Architecture

This repository contains two main components:

### 1. Infrastructure (Helm Chart)
- **OpenTelemetry Collectors**: Agent (DaemonSet) + Gateway (Deployment)
- **Prometheus**: Optional metrics storage with auto-discovery
- **Grafana**: Optional visualization with pre-configured dashboards
- **Conditional Deployment**: Use existing Prometheus/Grafana or deploy new instances

### 2. Platform Service
- **Backend API** (Golang): REST API for metrics onboarding, cost calculation, team/service management
- **Frontend UI** (React): Admin portal for metrics management with cost estimation

## 📁 Repository Structure

```
observe-simple-helm/
├── helm/                          # Infrastructure Helm chart
│   ├── Chart.yaml
│   ├── values.yaml               # Configuration
│   └── templates/
│       ├── namespace.yaml
│       ├── rbac.yaml
│       ├── otel-agent-daemonset.yaml
│       ├── otel-gateway-deployment.yaml
│       ├── prometheus-deployment.yaml    # Conditional
│       ├── grafana-deployment.yaml       # Conditional
│       ├── platform-api-deployment.yaml  # Backend + Frontend
│       ├── services.yaml
│       └── hpa.yaml
├── platform-service/              # Metrics onboarding application
│   ├── backend/                   # Golang REST API
│   │   ├── main.go
│   │   ├── auth.go
│   │   ├── handlers.go
│   │   ├── go.mod
│   │   └── Dockerfile
│   ├── frontend/                  # React UI
│   │   ├── src/
│   │   │   ├── App.js
│   │   │   ├── api.js
│   │   │   ├── components/
│   │   │   │   ├── Header.js
│   │   │   │   └── Navigation.js
│   │   │   └── pages/
│   │   │       ├── LoginPage.js
│   │   │       ├── Dashboard.js
│   │   │       ├── MetricsOnboarding.js
│   │   │       └── MetricsList.js
│   │   ├── package.json
│   │   ├── Dockerfile
│   │   └── nginx.conf
│   └── docker-compose.yaml       # Local development
├── configs/                       # OTel configurations
│   ├── otel-agent-config.yaml
│   ├── otel-gateway-config.yaml
│   └── filter-rules.yaml
└── docs/                          # Documentation
    ├── deployment.md
    ├── configuration.md
    └── examples.md
```

## 🚀 Quick Start

### Prerequisites
- Kubernetes cluster (1.24+)
- Helm 3.x
- kubectl configured
- Docker (for local development)

### Option 1: Deploy Everything (New Installation)

```bash
# Deploy infrastructure + platform service
helm install custom-metrics ./helm \
  --namespace custom-metrics \
  --create-namespace \
  --set deployPrometheus=true \
  --set deployGrafana=true
```

### Option 2: Use Existing Prometheus/Grafana

```bash
helm install custom-metrics ./helm \
  --namespace custom-metrics \
  --create-namespace \
  --set deployPrometheus=false \
  --set deployGrafana=false \
  --set existingPrometheus.enabled=true \
  --set existingPrometheus.service.name=prometheus-server \
  --set existingPrometheus.service.namespace=monitoring \
  --set existingGrafana.enabled=true \
  --set existingGrafana.service.name=grafana \
  --set existingGrafana.service.namespace=monitoring
```

## 🔧 Platform Service - Local Development

### Using Docker Compose

```bash
cd platform-service

# Build and start services
docker-compose up --build

# Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:8080
```

### Backend Development (Golang)

```bash
cd platform-service/backend

# Install dependencies
go mod download

# Run locally
go run .

# Build
go build -o platform-api

# Test
curl http://localhost:8080/health
```

### Frontend Development (React)

```bash
cd platform-service/frontend

# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

## 📊 Platform Service Features

### Authentication
- Admin login (demo: `admin/admin`)
- JWT-based authentication
- Protected routes

### Dashboard
- Total metrics count
- Pending approvals
- Active metrics
- Estimated monthly cost
- Recent metrics overview

### Metrics Onboarding
- **Metric Naming**: Enforces prefixes (`custom_*`, `application_*`, `business_*`, `platform_*`)
- **Dimensions/Labels**: Dynamic dimension management
- **Cardinality Calculation**: Automatic cardinality estimation
- **Cost Estimation**: Real-time cost calculation based on:
  - Data rate (events/second)
  - Cardinality
  - Ingestion, storage, and query costs
- **Team & Service Association**: Link metrics to teams and services

### Metrics Catalog
- View all metrics with status badges
- Filter by status (All, Active, Pending, Deprecated)
- Toggle metric status
- Edit/Delete metrics
- Cost summary

## 🔐 API Endpoints

### Authentication
```bash
# Login
POST /api/v1/auth/login
Body: {"username": "admin", "password": "admin"}
Response: {"token": "jwt-token"}

# Logout
POST /api/v1/auth/logout
```

### Metrics Management
```bash
# Get all metrics
GET /api/v1/metrics

# Create metric
POST /api/v1/metrics
Body: {
  "name": "custom_api_requests_total",
  "description": "Total API requests",
  "type": "counter",
  "unit": "requests",
  "dimensions": {"endpoint": "/api/v1/users", "method": "GET"},
  "estimated_data_rate": 100,
  "team_id": "team-1",
  "service_id": "service-1"
}

# Get metric by ID
GET /api/v1/metrics/:id

# Update metric
PUT /api/v1/metrics/:id

# Delete metric
DELETE /api/v1/metrics/:id

# Calculate cost
GET /api/v1/metrics/:id/cost
```

### Teams & Services
```bash
# List teams
GET /api/v1/teams

# List services
GET /api/v1/services
```

## 💰 Cost Calculation Formula

```
Monthly Cost = (Data Rate × 2,592,000 / 1,000,000) × $0.10 × Cardinality Multiplier

Where:
- Data Rate: events/second
- 2,592,000: seconds in 30 days
- $0.10: base cost per million events
- Cardinality Multiplier:
  - Low (< 100): 1.0x
  - Medium (100-1000): 1.5x
  - High (1000-10000): 2.5x
  - Very High (> 10000): 4.0x

Breakdown:
- Ingestion: 40% of total cost
- Storage: 40% of total cost
- Querying: 20% of total cost
```

## 🔍 Monitoring & Observability

### Infrastructure Components

#### OTel Agent (DaemonSet)
- Collects metrics from all nodes
- OTLP receivers: gRPC (4317), HTTP (4318)
- Forwards to Gateway

#### OTel Gateway (Deployment)
- Centralized metrics processing
- Filtering and routing
- Prometheus exporter on port 9464

#### Prometheus (Optional)
- Metrics storage
- 15-day retention
- Auto-discovery of OTel components
- Persistent storage (50Gi)

#### Grafana (Optional)
- Pre-configured dashboards
- Prometheus datasource
- Persistent storage (10Gi)

### Platform Service Metrics
- Backend exposes `/health` and `/ready` endpoints
- Frontend served via nginx

## 🎯 Use Cases

### 1. New Deployment (All Components)
Deploy complete infrastructure including Prometheus and Grafana:
```bash
helm install custom-metrics ./helm --set deployPrometheus=true --set deployGrafana=true
```

### 2. Integrate with Existing Monitoring
Use OTel with existing Prometheus/Grafana:
```bash
helm install custom-metrics ./helm \
  --set deployPrometheus=false \
  --set deployGrafana=false \
  --set existingPrometheus.enabled=true \
  --set existingPrometheus.service.name=your-prometheus
```

### 3. Platform Service Only
Deploy just the metrics onboarding application:
```bash
cd platform-service
docker-compose up
```

## 📈 Scaling

### Horizontal Pod Autoscaling (HPA)
Configured for:
- **OTel Gateway**: 2-10 replicas based on CPU (70%) and Memory (80%)
- **Platform API**: 2-10 replicas based on CPU (70%)

### Resource Requests/Limits
Properly configured for all components (see `values.yaml`)

## 🔒 Security

### Authentication
- JWT-based API authentication
- Token stored in localStorage
- Automatic token inclusion in requests

### Secrets Management
- JWT secret stored in Kubernetes Secret
- Change default passwords in production

### RBAC
- ServiceAccount for platform-api
- ClusterRole for Prometheus service discovery
- Proper namespace isolation

## 🛠️ Configuration

### Key values.yaml Settings

```yaml
# Conditional deployments
deployPrometheus: true
deployGrafana: true

# Existing installations
existingPrometheus:
  enabled: false
  service:
    name: prometheus-server
    namespace: monitoring
    port: 9090

# Platform service images
platformAPI:
  image:
    repository: your-registry/platform-api
    tag: latest
  jwtSecret: change-this-secret

platformUI:
  image:
    repository: your-registry/platform-ui
    tag: latest
```

## 📚 Documentation

- [Deployment Guide](docs/deployment.md)
- [Configuration Reference](docs/configuration.md)
- [Examples](docs/examples.md)

## 🐛 Troubleshooting

### Check Pod Status
```bash
kubectl get pods -n custom-metrics
```

### View Logs
```bash
# OTel Gateway
kubectl logs -n custom-metrics -l app=otel-collector-gateway

# Platform API
kubectl logs -n custom-metrics -l app=platform-api

# Platform UI
kubectl logs -n custom-metrics -l app=platform-ui
```

### Port Forward for Local Access
```bash
# Frontend UI
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-ui 3000:80

# Backend API
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-api 8080:8080

# Grafana (if deployed)
kubectl port-forward -n custom-metrics svc/grafana 3001:80
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Test locally with docker-compose
5. Submit pull request

## 📝 License

MIT License

## 🔗 Links

- OpenTelemetry: https://opentelemetry.io
- Prometheus: https://prometheus.io
- Grafana: https://grafana.com
- Gin (Go): https://gin-gonic.com
- React: https://react.dev
