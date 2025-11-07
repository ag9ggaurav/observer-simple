# Kubernetes Deployment Guide

This directory contains Kubernetes manifests for deploying the Platform Services microservices architecture.

## Prerequisites

1. **Kubernetes Cluster**: Ensure you have a local Kubernetes cluster running
   - Docker Desktop with Kubernetes enabled, OR
   - Minikube, OR
   - Kind (Kubernetes in Docker)

2. **kubectl**: Kubernetes CLI tool installed and configured

3. **Docker**: For building images locally

## Architecture

The deployment consists of three microservices, each serving both backend API and frontend UI:

- **home-service** (Port 8080/30080): Authentication, service catalog + React UI
- **smart-observe-service** (Port 8081/30081): Metrics management + React UI
- **mcp-query-service** (Port 8082/30082): Query service + React UI

Each service is a self-contained application with:
- Backend Go API serving on `/api/v1/*`
- Frontend React SPA served from `/` (static files from `/static/*`)
- Health endpoints at `/health` and `/ready`

## Quick Start

### Deploy All Services

```bash
cd platform-service-v2
./deploy-k8s.sh
```

This script will:
1. Build Docker images for all three services
2. Create the `platform-services` namespace
3. Deploy all services with ConfigMaps and PersistentVolumeClaims
4. Wait for deployments to be ready
5. Display service endpoints

### Access Services

Once deployed, services are accessible via NodePort:

- **Home Service**: http://localhost:30080 (Login page & Service Catalog)
- **Smart Observe Service**: http://localhost:30081 (Metrics Dashboard, Projects, Onboarding)
- **MCP Query Service**: http://localhost:30082 (Query Interface)

Each URL serves the complete application (frontend + backend APIs).

**API Endpoints** are available at:
- Home Service API: http://localhost:30080/api/v1
- Smart Observe API: http://localhost:30081/api/v1
- MCP Query API: http://localhost:30082/api/v1

## Manual Deployment

### 1. Build Docker Images

```bash
# Build home-service
docker build -t home-service:latest -f svcs/home-service/Dockerfile .

# Build smart-observe-service
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .

# Build mcp-query-service
docker build -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .
```

### 2. Create Namespace

```bash
kubectl apply -f k8s/namespace.yaml
```

### 3. Deploy Services

```bash
kubectl apply -f k8s/home-service.yaml
kubectl apply -f k8s/smart-observe-service.yaml
kubectl apply -f k8s/mcp-query-service.yaml
```

### 4. Verify Deployment

```bash
# Check pods
kubectl get pods -n platform-services

# Check services
kubectl get svc -n platform-services

# Check deployments
kubectl get deployments -n platform-services
```

## Configuration

### Environment Variables

Each service has a ConfigMap for configuration:

- `home-service-config`
- `smart-observe-config`
- `mcp-query-config`

**Important**: Change the `JWT_SECRET` in production!

Edit ConfigMaps:
```bash
kubectl edit configmap home-service-config -n platform-services
```

### Persistent Storage

The `smart-observe-service` uses a PersistentVolumeClaim for SQLite database storage:

```yaml
volumeMounts:
- name: data
  mountPath: /data
```

To view the PVC:
```bash
kubectl get pvc -n platform-services
```

## Scaling

Scale deployments:

```bash
# Scale home-service to 3 replicas
kubectl scale deployment home-service --replicas=3 -n platform-services

# Scale all services
kubectl scale deployment --all --replicas=3 -n platform-services
```

## Troubleshooting

### View Logs

```bash
# View logs for a specific service
kubectl logs -f deployment/home-service -n platform-services

# View logs for a specific pod
kubectl logs -f <pod-name> -n platform-services

# View logs from all replicas
kubectl logs -f -l app=home-service -n platform-services
```

### Describe Resources

```bash
# Describe a pod
kubectl describe pod <pod-name> -n platform-services

# Describe a deployment
kubectl describe deployment home-service -n platform-services

# Describe a service
kubectl describe service home-service -n platform-services
```

### Check Events

```bash
kubectl get events -n platform-services --sort-by='.lastTimestamp'
```

### Pod Shell Access

```bash
kubectl exec -it <pod-name> -n platform-services -- /bin/sh
```

### Image Pull Issues

If using local images with Minikube:

```bash
# Point your shell to minikube's docker-daemon
eval $(minikube docker-env)

# Rebuild images
docker build -t home-service:latest -f svcs/home-service/Dockerfile .
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .
docker build -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .
```

## Cleanup

### Remove All Resources

```bash
./cleanup-k8s.sh
```

Or manually:

```bash
# Delete namespace (removes all resources)
kubectl delete namespace platform-services

# Remove Docker images (optional)
docker rmi home-service:latest
docker rmi smart-observe-service:latest
docker rmi mcp-query-service:latest
```

## Resource Limits

Each service has defined resource requests and limits:

**home-service & mcp-query-service**:
- Requests: 128Mi memory, 100m CPU
- Limits: 512Mi memory, 500m CPU

**smart-observe-service**:
- Requests: 256Mi memory, 200m CPU
- Limits: 1Gi memory, 1000m CPU

Adjust these based on your cluster capacity:

```bash
kubectl edit deployment smart-observe-service -n platform-services
```

## Health Checks

All services include:
- **Liveness Probes**: Restart containers if they become unhealthy
- **Readiness Probes**: Remove containers from service endpoints if not ready

Check probe status:
```bash
kubectl describe pod <pod-name> -n platform-services | grep -A 5 Liveness
kubectl describe pod <pod-name> -n platform-services | grep -A 5 Readiness
```

## Service Communication

Services communicate using Kubernetes DNS:

- `home-service.platform-services.svc.cluster.local:8080`
- `smart-observe-service.platform-services.svc.cluster.local:8081`
- `mcp-query-service.platform-services.svc.cluster.local:8082`

Short form within the same namespace:
- `http://home-service:8080`
- `http://smart-observe-service:8081`
- `http://mcp-query-service:8082`

## Port Forwarding (Alternative to NodePort)

If you prefer port-forwarding over NodePort:

```bash
# Forward local port 8080 to home-service
kubectl port-forward deployment/home-service 8080:8080 -n platform-services

# Forward smart-observe-service
kubectl port-forward deployment/smart-observe-service 8081:8081 -n platform-services

# Forward mcp-query-service
kubectl port-forward deployment/mcp-query-service 8082:8082 -n platform-services
```

## Next Steps

1. **Set up Ingress**: For production-grade routing and TLS
2. **Add Monitoring**: Integrate Prometheus and Grafana
3. **CI/CD Pipeline**: Automate builds and deployments
4. **Secrets Management**: Use Kubernetes Secrets for sensitive data
5. **Network Policies**: Restrict inter-service communication
6. **Horizontal Pod Autoscaling**: Auto-scale based on metrics

## Support

For issues or questions, check:
- Pod logs: `kubectl logs -f <pod-name> -n platform-services`
- Events: `kubectl get events -n platform-services`
- Resource status: `kubectl get all -n platform-services`
