# Infrastructure Services Platform v2.0

A microservices-based observability and metrics platform built on Kubernetes and OpenTelemetry.

## 🏗️ Architecture

This platform follows a microservices architecture with the following components:

### Core Services
- **Home Service**: Service catalog and main landing page
- **Smart Observe**: Metrics onboarding and management
- **MCP Query Service**: AI-powered metrics querying with threshold monitoring

### Infrastructure
- **OTel Gateway**: Centralized metrics collection
- **Prometheus**: Metrics storage
- **Grafana**: Visualization

## 📁 Project Structure

```
platform-service-v2/
├── README.md                          # This file
├── go.mod                            # Root workspace module
├── go.sum
├── Makefile                          # Build automation
├── docker-compose.yml                # Local development
├── docs/                             # Documentation
│   ├── architecture.md
│   ├── deployment.md
│   └── api-specs/
├── scripts/                          # Automation scripts
│   ├── build.sh
│   ├── deploy.sh
│   └── test.sh
├── configs/                          # Environment configs
│   ├── development/
│   ├── staging/
│   └── production/
├── deployments/                      # K8s manifests
│   ├── namespace.yaml
│   ├── rbac.yaml
│   └── monitoring/
└── svcs/                            # Microservices
    ├── home-service/                # Service catalog & UI
    ├── smart-observe-service/       # Metrics onboarding
    ├── mcp-query-service/          # AI metrics querying
    └── shared/                      # Shared libraries
        ├── common/
        ├── proto/
        ├── middleware/
        └── database/
```

## 🚀 Quick Start

### Prerequisites
- Go 1.21+
- Node.js 18+
- Docker & Docker Compose
- Kubernetes cluster (optional)

### Local Development

```bash
# Start all services
make dev

# Or use docker-compose
docker-compose up

# Build all services
make build

# Run tests
make test
```

### Service URLs (Local)
- Home Service (Frontend): http://localhost:3000
- Home Service (API): http://localhost:8080
- Smart Observe: http://localhost:8081
- MCP Query: http://localhost:8082
- Grafana: http://localhost:3001

## 🔧 Development

### Adding a New Service

```bash
# Create service structure
mkdir -p svcs/my-service/{cmd,internal,api,pkg}

# Initialize Go module
cd svcs/my-service
go mod init github.com/yourorg/platform-service-v2/svcs/my-service
```

### Building Individual Services

```bash
# Build home service
make build-home

# Build smart-observe
make build-smart-observe

# Build mcp-query
make build-mcp-query
```

## 📊 Monitoring

Each service exposes:
- `/health` - Health check endpoint
- `/ready` - Readiness probe
- `/metrics` - Prometheus metrics

## 🔐 Security

- JWT-based authentication
- RBAC for Kubernetes resources
- TLS for inter-service communication
- API key authentication for external access

## 📖 Documentation

- [Architecture Overview](docs/architecture.md)
- [Deployment Guide](docs/deployment.md)
- [API Specifications](docs/api-specs/)

## 🤝 Contributing

1. Create feature branch
2. Make changes
3. Run tests: `make test`
4. Submit PR

## 📄 License

Internal use only
