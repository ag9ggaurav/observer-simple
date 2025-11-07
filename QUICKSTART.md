# Quick Start - Manual Deployment Steps

## Step 1: Build Backend Locally (Skip Docker for now)
```bash
cd platform-service/backend
go build -o backend .
```

## Step 2: Test Backend Locally
```bash
# Run backend
./backend

# In another terminal, test it
curl http://localhost:8080/health
```

## Step 3: Deploy Just the Infrastructure (Without Platform Service)

Create a minimal values file for testing:

```bash
cat > /tmp/test-values.yaml <<'EOF'
# Disable platform services initially
platformAPI:
  replicaCount: 0
  
platformUI:
  replicaCount: 0

# Keep observability stack
deployPrometheus: true
deployGrafana: true

# Smaller resources for testing
otelAgent:
  resources:
    limits:
      cpu: 100m
      memory: 256Mi
    requests:
      cpu: 50m
      memory: 128Mi

otelGateway:
  replicas: 1
  resources:
    limits:
      cpu: 200m
      memory: 512Mi
    requests:
      cpu: 100m
      memory: 256Mi

prometheus:
  resources:
    limits:
      cpu: 200m
      memory: 1Gi
    requests:
      cpu: 100m
      memory: 512Mi
  storage:
    size: 5Gi

grafana:
  persistence:
    enabled: true
    size: 2Gi

hpa:
  otelGateway:
    enabled: false
  platformApi:
    enabled: false
EOF
```

## Step 4: Deploy with Helm
```bash
# Create namespace
kubectl create namespace custom-metrics

# Install Helm chart
helm install custom-metrics-infra ./helm \
  --namespace custom-metrics \
  -f /tmp/test-values.yaml \
  --wait \
  --timeout 10m
```

## Step 5: Verify Deployment
```bash
# Check pods
kubectl get pods -n custom-metrics

# Watch until all are Running
kubectl get pods -n custom-metrics -w
```

## Step 6: Access Services

### Grafana
```bash
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-grafana 3000:80
```
Open: http://localhost:3000 (admin/admin123)

### Prometheus
```bash
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-prometheus 9090:9090
```
Open: http://localhost:9090

### OTel Gateway (for sending metrics)
```bash
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-otel-gateway 4318:4318
```

## Step 7: Run Platform Service Locally (Outside K8s)

In one terminal:
```bash
cd platform-service/backend
export K8S_NAMESPACE=custom-metrics
export FILTER_CONFIGMAP_NAME=otel-gateway-filter-rules

# For local testing, disable syncer or run with port-forward to k8s
./backend
```

In another terminal:
```bash
cd platform-service/frontend
npm start
```

Access UI: http://localhost:3000

##  Step 8: Test the Flow

1. Go to http://localhost:3000 (Frontend)
2. Login
3. Navigate to Smart Observe
4. Onboard a metric
5. Check if it's saved in SQLite (`ls -la backend/metrics.db`)
6. Update metric status to `active`
7. Check if syncer updates ConfigMap:
   ```bash
   kubectl get configmap -n custom-metrics otel-gateway-filter-rules -o yaml
   ```

## Troubleshooting

### If pods don't start:
```bash
kubectl describe pod -n custom-metrics <pod-name>
kubectl logs -n custom-metrics <pod-name>
```

### If storage issues:
```bash
# Check storage class
kubectl get storageclass

# K3s should have `local-path` by default
```

### If OTel pods crash:
Check the ConfigMaps are correct:
```bash
kubectl get cm -n custom-metrics
kubectl get cm -n custom-metrics otel-agent-config -o yaml
kubectl get cm -n custom-metrics otel-gateway-config -o yaml
```

## Clean Up
```bash
helm uninstall custom-metrics-infra -n custom-metrics
kubectl delete namespace custom-metrics
```

## Next: Build Docker Images Later

Once everything works locally, then build the Docker images:

```bash
# Backend
cd platform-service/backend
docker build -t platform-api:latest .

# Frontend  
cd ../frontend
docker build -t platform-ui:latest .
```

Then redeploy with platform services enabled.
