# 🌟 Gruve Observability Platform# Custom Metrics Infrastructure Platform



> **A production-ready Kubernetes-native observability platform with AI-powered metrics analysis, smart onboarding, and comprehensive visualization.**A comprehensive metrics infrastructure solution with conditional Prometheus/Grafana deployment and a metrics onboarding platform with cost estimation.



[![Kubernetes](https://img.shields.io/badge/Kubernetes-1.24+-326CE5?logo=kubernetes&logoColor=white)](https://kubernetes.io/)## 🏗️ Architecture

[![Go](https://img.shields.io/badge/Go-1.21+-00ADD8?logo=go&logoColor=white)](https://golang.org/)

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://python.org/)This repository contains two main components:

[![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=black)](https://react.dev/)

[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)### 1. Infrastructure (Helm Chart)

- **OpenTelemetry Collectors**: Agent (DaemonSet) + Gateway (Deployment)

---- **Prometheus**: Optional metrics storage with auto-discovery

- **Grafana**: Optional visualization with pre-configured dashboards

## 📑 Table of Contents- **Conditional Deployment**: Use existing Prometheus/Grafana or deploy new instances



- [Overview](#-overview)### 2. Platform Service

- [Architecture](#-architecture)- **Backend API** (Golang): REST API for metrics onboarding, cost calculation, team/service management

- [Features](#-features)- **Frontend UI** (React): Admin portal for metrics management with cost estimation

- [Quick Start](#-quick-start)

- [Services](#-services)## 📁 Repository Structure

- [Deployment](#-deployment)

- [Operations](#-operations)```

- [Development](#-development)observe-simple-helm/

- [API Documentation](#-api-documentation)├── helm/                          # Infrastructure Helm chart

- [Troubleshooting](#-troubleshooting)│   ├── Chart.yaml

│   ├── values.yaml               # Configuration

---│   └── templates/

│       ├── namespace.yaml

## 🎯 Overview│       ├── rbac.yaml

│       ├── otel-agent-daemonset.yaml

The **Gruve Observability Platform** is a comprehensive monitoring solution that combines:│       ├── otel-gateway-deployment.yaml

│       ├── prometheus-deployment.yaml    # Conditional

- **Smart Metrics Onboarding** - Streamline metrics discovery and management│       ├── grafana-deployment.yaml       # Conditional

- **AI-Powered Analysis** - Model Context Protocol (MCP) integration with anomaly detection│       ├── platform-api-deployment.yaml  # Backend + Frontend

- **Real-time Visualization** - Grafana dashboards with custom metrics│       ├── services.yaml

- **Cost Management** - Track and estimate observability costs│       └── hpa.yaml

- **GPU Monitoring** - NVIDIA DCGM integration for GPU metrics├── platform-service/              # Metrics onboarding application

- **OpenTelemetry Integration** - Industry-standard telemetry collection│   ├── backend/                   # Golang REST API

│   │   ├── main.go

### 🏆 Key Differentiators│   │   ├── auth.go

│   │   ├── handlers.go

✅ **MCP Protocol Implementation** - First observability platform with native Anthropic MCP support  │   │   ├── go.mod

✅ **ML-Based Anomaly Detection** - Isolation Forest, Prophet, Z-Score algorithms  │   │   └── Dockerfile

✅ **Metrics Lifecycle Management** - Full onboarding, approval, and deprecation workflow  │   ├── frontend/                  # React UI

✅ **Multi-Tenant Ready** - Team and project-based metric organization  │   │   ├── src/

✅ **GPU-Aware** - Built-in NVIDIA GPU monitoring via DCGM  │   │   │   ├── App.js

│   │   │   ├── api.js

---│   │   │   ├── components/

│   │   │   │   ├── Header.js

## 🏗️ Architecture│   │   │   │   └── Navigation.js

│   │   │   └── pages/

### System Topology│   │   │       ├── LoginPage.js

│   │   │       ├── Dashboard.js

```│   │   │       ├── MetricsOnboarding.js

┌──────────────┐         ┌───────────────┐         ┌──────────────┐│   │   │       └── MetricsList.js

│   Browser    │────────▶│  Home Service │────────▶│   Backend    ││   │   ├── package.json

│              │  Auth   │  (30080)      │  API    │   Services   ││   │   ├── Dockerfile

└──────────────┘         └───────────────┘         └──────────────┘│   │   └── nginx.conf

                                ││   └── docker-compose.yaml       # Local development

                    ┌───────────┼───────────┐├── configs/                       # OTel configurations

                    ▼           ▼           ▼│   ├── otel-agent-config.yaml

            ┌──────────┐  ┌──────────┐  ┌──────────┐│   ├── otel-gateway-config.yaml

            │  Smart   │  │   MCP    │  │ Grafana  ││   └── filter-rules.yaml

            │ Observe  │  │  Query   │  │ (30083)  │└── docs/                          # Documentation

            │ (30081)  │  │ (30082)  │  │          │    ├── deployment.md

            └──────────┘  └──────────┘  └──────────┘    ├── configuration.md

                    │           │           │    └── examples.md

                    └───────────┼───────────┘```

                                ▼

                        ┌──────────────┐## 🚀 Quick Start

                        │  Prometheus  │

                        │   (9090)     │### Prerequisites

                        └──────────────┘- Kubernetes cluster (1.24+)

                                ▲- Helm 3.x

                                │- kubectl configured

                        ┌──────────────┐- Docker (for local development)

                        │ OTEL Gateway │

                        │   (4317)     │### Option 1: Deploy Everything (New Installation)

                        └──────────────┘

                                ▲```bash

                                │# Deploy infrastructure + platform service

                        ┌──────────────┐helm install custom-metrics ./helm \

                        │ OTEL Agents  │  --namespace custom-metrics \

                        │ (DaemonSet)  │  --create-namespace \

                        └──────────────┘  --set deployPrometheus=true \

```  --set deployGrafana=true

```

### 📦 Component Stack

### Option 2: Use Existing Prometheus/Grafana

| Layer | Components | Purpose |

|-------|-----------|---------|```bash

| **Frontend** | React 18, React Router | User interfaces for all services |helm install custom-metrics ./helm \

| **Backend** | Go (Gin), Python (FastAPI) | REST APIs, business logic |  --namespace custom-metrics \

| **Data Collection** | OTEL Agent, OTEL Gateway | Metrics aggregation and forwarding |  --create-namespace \

| **Storage** | Prometheus, PostgreSQL 15 | Time series + relational data |  --set deployPrometheus=false \

| **Visualization** | Grafana, Custom Dashboards | Metrics visualization |  --set deployGrafana=false \

| **AI/ML** | Scikit-learn, Prophet, MCP | Anomaly detection, AI integration |  --set existingPrometheus.enabled=true \

| **Infrastructure** | Kubernetes, Docker | Container orchestration |  --set existingPrometheus.service.name=prometheus-server \

  --set existingPrometheus.service.namespace=monitoring \

---  --set existingGrafana.enabled=true \

  --set existingGrafana.service.name=grafana \

## ✨ Features  --set existingGrafana.service.namespace=monitoring

```

### 🏠 Home Service

- 🔐 **JWT Authentication** - Secure token-based auth## 🔧 Platform Service - Local Development

- 🎨 **Service Catalog** - Central service discovery

- 📊 **System Diagram** - Interactive architecture visualization### Using Docker Compose

- 🚀 **Rocket-themed UI** - Modern, responsive design

```bash

### 📊 Smart Observe Servicecd platform-service

- 📝 **Metrics Onboarding** - Guided metric registration

- 💰 **Cost Estimation** - Real-time observability cost calculation# Build and start services

- 👥 **Team Management** - Multi-tenant organizationdocker-compose up --build

- 🏷️ **Tagging & Metadata** - Rich metric classification

- ⚖️ **Approval Workflow** - Controlled metric lifecycle# Access the application

- 🔍 **Discovery** - Automatic Prometheus metric discovery# Frontend: http://localhost:3000

# Backend API: http://localhost:8080

### 🤖 MCP Query Service```

- 🧠 **AI-Powered Queries** - Model Context Protocol integration

- 📈 **PromQL Interface** - Advanced Prometheus querying### Backend Development (Golang)

- ⚠️ **Anomaly Detection** - ML-based anomaly identification

  - Isolation Forest```bash

  - Prophet (time series forecasting)cd platform-service/backend

  - Z-Score analysis

- 🚨 **Alert Management** - Create and manage alerts# Install dependencies

- 🛠️ **5 MCP Tools**:go mod download

  1. `query_metrics` - Execute PromQL queries

  2. `detect_anomalies` - Run anomaly detection# Run locally

  3. `create_alert` - Configure alertsgo run .

  4. `list_alerts` - View all alerts

  5. `check_alert` - Verify alert status# Build

go build -o platform-api

### 📈 Grafana Integration

- 📊 Pre-configured dashboards# Test

- 🔗 Prometheus data sourcecurl http://localhost:8080/health

- 🎨 Custom metrics visualization```

- 🚨 Alert notifications

### Frontend Development (React)

### 🌐 OpenTelemetry Pipeline

- **OTEL Agent (DaemonSet)** - Node-level collection```bash

- **OTEL Gateway (Deployment)** - Centralized aggregationcd platform-service/frontend

- **GPU Support** - NVIDIA DCGM scraping

- **Kubernetes Service Discovery** - Auto-discovery of endpoints# Install dependencies

npm install

---

# Start development server

## 🚀 Quick Startnpm start



### Prerequisites# Build for production

npm run build

- Kubernetes cluster (1.24+)```

- kubectl configured

- Docker or containerd runtime## 📊 Platform Service Features

- Access to cluster IP: 10.7.254.20

### Authentication

### 1. Clone Repository- Admin login (demo: `admin/admin`)

- JWT-based authentication

```bash- Protected routes

git clone https://github.com/ag9ggaurav/observer-simple.git

cd observer-simple### Dashboard

```- Total metrics count

- Pending approvals

### 2. Deploy Services- Active metrics

- Estimated monthly cost

```bash- Recent metrics overview

# Apply Kubernetes manifests

cd platform-service-v2/k8s### Metrics Onboarding

kubectl apply -f namespace.yaml- **Metric Naming**: Enforces prefixes (`custom_*`, `application_*`, `business_*`, `platform_*`)

kubectl apply -f .- **Dimensions/Labels**: Dynamic dimension management

- **Cardinality Calculation**: Automatic cardinality estimation

# Wait for pods to be ready- **Cost Estimation**: Real-time cost calculation based on:

kubectl wait --for=condition=ready pod -n platform-services --all --timeout=300s  - Data rate (events/second)

```  - Cardinality

  - Ingestion, storage, and query costs

### 3. Access Services- **Team & Service Association**: Link metrics to teams and services



| Service | URL | Credentials |### Metrics Catalog

|---------|-----|-------------|- View all metrics with status badges

| Home Service | http://10.7.254.20:30080 | admin / admin |- Filter by status (All, Active, Pending, Deprecated)

| Smart Observe | http://10.7.254.20:30081 | (authenticated) |- Toggle metric status

| MCP Query | http://10.7.254.20:30082 | (authenticated) |- Edit/Delete metrics

| Grafana | http://10.7.254.20:30083 | admin / admin |- Cost summary

| System Diagram | http://10.7.254.20:30080/system-diagram | - |

## 🔐 API Endpoints

### 4. Verify Deployment

### Authentication

```bash```bash

# Check pod status# Login

kubectl get pods -n platform-servicesPOST /api/v1/auth/login

Body: {"username": "admin", "password": "admin"}

# Test servicesResponse: {"token": "jwt-token"}

./scripts/testing/test-services.sh

```# Logout

POST /api/v1/auth/logout

---```



## 🛠️ Services### Metrics Management

```bash

### Home Service (Port 30080)# Get all metrics

GET /api/v1/metrics

**Technology**: Go + Gin, React  

**Purpose**: Authentication, service discovery, system visualization# Create metric

POST /api/v1/metrics

**API Endpoints**:Body: {

```bash  "name": "custom_api_requests_total",

POST   /api/v1/auth/login      # User login  "description": "Total API requests",

POST   /api/v1/auth/logout     # User logout  "type": "counter",

GET    /api/v1/services        # List all services  "unit": "requests",

GET    /health                 # Health check  "dimensions": {"endpoint": "/api/v1/users", "method": "GET"},

```  "estimated_data_rate": 100,

  "team_id": "team-1",

**Frontend Routes**:  "service_id": "service-1"

- `/` - Landing page with service catalog}

- `/services` - Service grid view

- `/system-diagram` - Interactive architecture diagram# Get metric by ID

GET /api/v1/metrics/:id

### Smart Observe Service (Port 30081)

# Update metric

**Technology**: Go + Gin, React, PostgreSQL  PUT /api/v1/metrics/:id

**Purpose**: Metrics lifecycle management, cost tracking

# Delete metric

**API Endpoints**:DELETE /api/v1/metrics/:id

```bash

GET    /api/v1/metrics                # List all metrics# Calculate cost

POST   /api/v1/metrics                # Create metricGET /api/v1/metrics/:id/cost

GET    /api/v1/metrics/:id            # Get metric details```

PUT    /api/v1/metrics/:id            # Update metric

DELETE /api/v1/metrics/:id            # Delete metric### Teams & Services

POST   /api/v1/metrics/onboard        # Onboard new metric```bash

GET    /api/v1/metrics/:id/cost       # Calculate cost# List teams

GET    /api/v1/teams                  # List teamsGET /api/v1/teams

GET    /api/v1/projects               # List projects

```# List services

GET /api/v1/services

**Frontend Pages**:```

- `/dashboard` - Overview with stats

- `/onboard` - Metrics onboarding wizard## 💰 Cost Calculation Formula

- `/metrics` - Metrics catalog with filters

```

### MCP Query Service (Port 30082)Monthly Cost = (Data Rate × 2,592,000 / 1,000,000) × $0.10 × Cardinality Multiplier



**Technology**: Python + FastAPI, React, SQLAlchemy  Where:

**Purpose**: AI-powered queries, anomaly detection, MCP protocol- Data Rate: events/second

- 2,592,000: seconds in 30 days

**API Endpoints**:- $0.10: base cost per million events

```bash- Cardinality Multiplier:

POST   /api/v1/mcp                    # MCP JSON-RPC endpoint  - Low (< 100): 1.0x

GET    /api/v1/mcp/info               # MCP server capabilities  - Medium (100-1000): 1.5x

POST   /api/v1/query                  # PromQL query execution  - High (1000-10000): 2.5x

POST   /api/v1/anomaly/detect         # Run anomaly detection  - Very High (> 10000): 4.0x

POST   /api/v1/alerts                 # Create alert

GET    /api/v1/alerts                 # List alertsBreakdown:

GET    /health                        # Health check- Ingestion: 40% of total cost

```- Storage: 40% of total cost

- Querying: 20% of total cost

**MCP Tools** (via `/api/v1/mcp`):```

```json

{## 🔍 Monitoring & Observability

  "jsonrpc": "2.0",

  "method": "tools/call",### Infrastructure Components

  "params": {

    "name": "query_metrics",#### OTel Agent (DaemonSet)

    "arguments": {"query": "up"}- Collects metrics from all nodes

  }- OTLP receivers: gRPC (4317), HTTP (4318)

}- Forwards to Gateway

```

#### OTel Gateway (Deployment)

**Frontend Pages**:- Centralized metrics processing

- `/mcp` - MCP Tools UI with interactive tool execution- Filtering and routing

- `/query` - PromQL query interface- Prometheus exporter on port 9464

- `/anomalies` - Anomaly detection dashboard

#### Prometheus (Optional)

---- Metrics storage

- 15-day retention

## 📦 Deployment- Auto-discovery of OTel components

- Persistent storage (50Gi)

### Using Scripts

#### Grafana (Optional)

#### Production Deployment- Pre-configured dashboards

- Prometheus datasource

```bash- Persistent storage (10Gi)

# Rebuild all services with latest code

./scripts/deployment/rebuild-all-services.sh### Platform Service Metrics

```- Backend exposes `/health` and `/ready` endpoints

- Frontend served via nginx

This script:

1. Builds Docker images for all services## 🎯 Use Cases

2. Loads images into containerd (k8s.io namespace)

3. Force deletes existing pods### 1. New Deployment (All Components)

4. Waits for new pods to be readyDeploy complete infrastructure including Prometheus and Grafana:

5. Displays service URLs```bash

helm install custom-metrics ./helm --set deployPrometheus=true --set deployGrafana=true

#### Cleanup & Restart```



```bash### 2. Integrate with Existing Monitoring

# Clean old containers and restart servicesUse OTel with existing Prometheus/Grafana:

./scripts/maintenance/cleanup-and-restart.sh```bash

```helm install custom-metrics ./helm \

  --set deployPrometheus=false \

This script:  --set deployGrafana=false \

1. Force deletes all pods in platform-services namespace  --set existingPrometheus.enabled=true \

2. Removes old Docker containers and images  --set existingPrometheus.service.name=your-prometheus

3. Cleans up containerd containers and images```

4. Restarts all deployments

5. Waits for pods to be ready### 3. Platform Service Only

Deploy just the metrics onboarding application:

### Using Kubernetes Manifests```bash

cd platform-service

```bashdocker-compose up

cd platform-service-v2/k8s```



# Deploy all services## 📈 Scaling

kubectl apply -f namespace.yaml

kubectl apply -f home-service.yaml### Horizontal Pod Autoscaling (HPA)

kubectl apply -f smart-observe-service.yamlConfigured for:

kubectl apply -f mcp-query-service.yaml- **OTel Gateway**: 2-10 replicas based on CPU (70%) and Memory (80%)

- **Platform API**: 2-10 replicas based on CPU (70%)

# Check status

kubectl get all -n platform-services### Resource Requests/Limits

```Properly configured for all components (see `values.yaml`)



---## 🔒 Security



## 🔧 Operations### Authentication

- JWT-based API authentication

### Monitoring- Token stored in localStorage

- Automatic token inclusion in requests

```bash

# Check pod status### Secrets Management

kubectl get pods -n platform-services- JWT secret stored in Kubernetes Secret

- Change default passwords in production

# View logs

kubectl logs -l app=home-service -n platform-services --tail=100### RBAC

kubectl logs -l app=smart-observe-service -n platform-services --tail=100- ServiceAccount for platform-api

kubectl logs -l app=mcp-query-service -n platform-services --tail=100- ClusterRole for Prometheus service discovery

- Proper namespace isolation

# Check events

kubectl get events -n platform-services --sort-by='.lastTimestamp'## 🛠️ Configuration

```

### Key values.yaml Settings

### Scaling

```yaml

```bash# Conditional deployments

# Scale deploymentdeployPrometheus: true

kubectl scale deployment/home-service -n platform-services --replicas=3deployGrafana: true



# Auto-scaling (HPA)# Existing installations

kubectl autoscale deployment/home-service \existingPrometheus:

  -n platform-services \  enabled: false

  --cpu-percent=70 \  service:

  --min=2 \    name: prometheus-server

  --max=10    namespace: monitoring

```    port: 9090



### Database Operations# Platform service images

platformAPI:

```bash  image:

# Access PostgreSQL    repository: your-registry/platform-api

kubectl exec -it -n platform-services deployment/postgresql -- psql -U observe -d observe_db    tag: latest

  jwtSecret: change-this-secret

# Backup database

kubectl exec -n platform-services deployment/postgresql -- \platformUI:

  pg_dump -U observe observe_db > backup.sql  image:

    repository: your-registry/platform-ui

# Restore database    tag: latest

cat backup.sql | kubectl exec -i -n platform-services deployment/postgresql -- \```

  psql -U observe observe_db

```## 📚 Documentation



---- [Deployment Guide](docs/deployment.md)

- [Configuration Reference](docs/configuration.md)

## 💻 Development- [Examples](docs/examples.md)



### Local Development Setup## 🐛 Troubleshooting



```bash### Check Pod Status

# Start local dev environment```bash

./scripts/development/dev-setup.shkubectl get pods -n custom-metrics

```

# Or manually with Docker Compose

cd platform-service-v2### View Logs

docker-compose up --build```bash

```# OTel Gateway

kubectl logs -n custom-metrics -l app=otel-collector-gateway

**Access Local Services**:

- Home: http://localhost:30080# Platform API

- Smart Observe: http://localhost:30081kubectl logs -n custom-metrics -l app=platform-api

- MCP Query: http://localhost:30082

- PostgreSQL: localhost:5432# Platform UI

kubectl logs -n custom-metrics -l app=platform-ui

### Building Docker Images```



```bash### Port Forward for Local Access

cd platform-service-v2```bash

# Frontend UI

# Build home-servicekubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-ui 3000:80

docker build -t home-service:latest -f svcs/home-service/Dockerfile .

# Backend API

# Build smart-observe-servicekubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-api 8080:8080

docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .

# Grafana (if deployed)

# Build mcp-query-servicekubectl port-forward -n custom-metrics svc/grafana 3001:80

docker build -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .```

```

## 🤝 Contributing

### Testing

1. Fork the repository

```bash2. Create feature branch

# Run service tests3. Make changes

./scripts/testing/test-services.sh4. Test locally with docker-compose

5. Submit pull request

# Test specific service

curl http://10.7.254.20:30080/health## 📝 License

curl http://10.7.254.20:30081/api/v1/metrics

curl http://10.7.254.20:30082/api/v1/mcp/infoMIT License

```

## 🔗 Links

---

- OpenTelemetry: https://opentelemetry.io

## 📚 API Documentation- Prometheus: https://prometheus.io

- Grafana: https://grafana.com

### Authentication Flow- Gin (Go): https://gin-gonic.com

- React: https://react.dev

```bash
# 1. Login
curl -X POST http://10.7.254.20:30080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin"}'

# Response: {"token": "eyJhbGciOi..."}

# 2. Use token in subsequent requests
curl -X GET http://10.7.254.20:30081/api/v1/metrics \
  -H "Authorization: Bearer eyJhbGciOi..."
```

### Metrics Onboarding

```bash
curl -X POST http://10.7.254.20:30081/api/v1/metrics \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "custom_api_requests_total",
    "description": "Total API requests",
    "type": "counter",
    "unit": "requests",
    "labels": {
      "endpoint": "/api/users",
      "method": "GET"
    },
    "estimated_data_rate": 100,
    "team_id": "platform-team",
    "service_id": "api-gateway"
  }'
```

### MCP Query

```bash
# Query metrics
curl -X POST http://10.7.254.20:30082/api/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": {
      "name": "query_metrics",
      "arguments": {
        "query": "up",
        "time_range": "1h"
      }
    },
    "id": 1
  }'
```

---

## 🐛 Troubleshooting

### Pods Not Starting

```bash
# Check pod events
kubectl describe pod -n platform-services <pod-name>

# Common issues:
# 1. ImagePullBackOff - Image not in containerd
#    Solution: Run ./scripts/deployment/rebuild-all-services.sh

# 2. CrashLoopBackOff - Application error
#    Solution: Check logs
kubectl logs -n platform-services <pod-name> --previous

# 3. ErrImageNeverPull - imagePullPolicy=Never but image not local
#    Solution: Rebuild and load image into containerd
```

### Services Not Accessible

```bash
# Check service status
kubectl get svc -n platform-services

# Verify NodePort services
kubectl get svc -n platform-services | grep NodePort

# Test from within cluster
kubectl run -it --rm debug --image=curlimages/curl --restart=Never -- \
  curl http://home-service.platform-services.svc:8080/health
```

---

## 📂 Repository Structure

```
observe-simple/
├── README.md                          # This file
├── platform-service-v2/               # Main services directory
│   ├── svcs/
│   │   ├── home-service/              # Home service (Go + React)
│   │   ├── smart-observe-service/     # Smart Observe (Go + React)
│   │   └── mcp-query-service/         # MCP Query (Python + React)
│   ├── k8s/                           # Kubernetes manifests
│   └── docker-compose.yml             # Local development
├── scripts/                           # Operational scripts
│   ├── deployment/                    # Deployment scripts
│   ├── maintenance/                   # Maintenance scripts
│   ├── testing/                       # Testing scripts
│   └── development/                   # Development scripts
├── helm/                              # Helm chart
└── docs/                              # Documentation
```

---

## 📄 License

This project is licensed under the MIT License.

---

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/ag9ggaurav/observer-simple/issues)
- **Documentation**: [docs/](./docs/)

---

**Built with ❤️ by the Gruve Team** 🚀
