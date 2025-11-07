# Quick Reference Guide

## 🚀 Common Commands

### Deployment

```bash
# Full installation (everything)
helm install custom-metrics ./helm \
  --namespace custom-metrics \
  --create-namespace

# With existing Prometheus/Grafana
helm install custom-metrics ./helm \
  --set deployPrometheus=false \
  --set deployGrafana=false \
  --set existingPrometheus.enabled=true

# Upgrade
helm upgrade custom-metrics ./helm

# Uninstall
helm uninstall custom-metrics -n custom-metrics
```

### Access Services

```bash
# Frontend UI
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-ui 3000:80
# http://localhost:3000

# Backend API
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-api 8080:8080
# http://localhost:8080

# Prometheus (if deployed)
kubectl port-forward -n custom-metrics svc/prometheus 9090:9090
# http://localhost:9090

# Grafana (if deployed)
kubectl port-forward -n custom-metrics svc/grafana 3001:80
# http://localhost:3001
```

### Logs

```bash
# Platform API (includes syncer logs)
kubectl logs -n custom-metrics -l app=platform-api -f

# Platform UI
kubectl logs -n custom-metrics -l app=platform-ui -f

# OTel Gateway
kubectl logs -n custom-metrics -l app=otel-collector-gateway -f

# OTel Agent (specific pod)
kubectl logs -n custom-metrics -l app=otel-collector-agent -f --tail=100
```

### Status Checks

```bash
# All pods
kubectl get pods -n custom-metrics

# Services
kubectl get svc -n custom-metrics

# ConfigMaps
kubectl get cm -n custom-metrics

# HPA status
kubectl get hpa -n custom-metrics
```

## 📋 API Endpoints

### Authentication
```bash
# Login
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'

# Response: {"token": "your-jwt-token"}

# Logout
curl -X POST http://localhost:8080/api/v1/auth/logout \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Metrics

```bash
# List all metrics
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8080/api/v1/metrics

# Create metric
curl -X POST http://localhost:8080/api/v1/metrics \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "custom_api_requests_total",
    "type": "counter",
    "description": "Total API requests",
    "unit": "requests",
    "dimensions": {"endpoint": "/api/users", "method": "GET"},
    "estimated_data_rate": 100,
    "team_id": "team-1",
    "service_id": "service-1"
  }'

# Get metric
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8080/api/v1/metrics/METRIC_ID

# Update metric (approve)
curl -X PUT http://localhost:8080/api/v1/metrics/METRIC_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "active"}'

# Delete metric
curl -X DELETE http://localhost:8080/api/v1/metrics/METRIC_ID \
  -H "Authorization: Bearer YOUR_TOKEN"

# Calculate cost
curl -X POST http://localhost:8080/api/v1/metrics/METRIC_ID/calculate-cost \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Teams & Services

```bash
# List teams
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8080/api/v1/teams

# List services
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8080/api/v1/services
```

## 🔍 Troubleshooting

### Pod Not Starting

```bash
# Describe pod
kubectl describe pod -n custom-metrics POD_NAME

# Check events
kubectl get events -n custom-metrics --sort-by='.lastTimestamp'

# Check resources
kubectl top pods -n custom-metrics
```

### ConfigMap Not Updating

```bash
# Check syncer is running
kubectl logs -n custom-metrics -l app=platform-api | grep "ConfigMap syncer"

# Expected: "ConfigMap syncer started (interval: 30s)"

# Verify RBAC
kubectl auth can-i update configmaps \
  --as=system:serviceaccount:custom-metrics:platform-api \
  -n custom-metrics

# Should return: yes

# Manual ConfigMap view
kubectl get cm -n custom-metrics otel-gateway-filter-rules -o yaml
```

### Metrics Not Appearing in Prometheus

```bash
# Check OTel Gateway is scraping
curl http://localhost:9464/metrics  # via port-forward

# Check Prometheus targets
# Open Prometheus UI → Status → Targets
# Look for otel-gateway job

# Test metric submission
kubectl port-forward -n custom-metrics ds/otel-collector-agent 4318:4318

curl -X POST http://localhost:4318/v1/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "resourceMetrics": [{
      "scopeMetrics": [{
        "metrics": [{
          "name": "custom_test_metric",
          "sum": {
            "dataPoints": [{
              "asDouble": 42,
              "timeUnixNano": "'$(date +%s%N)'"
            }]
          }
        }]
      }]
    }]
  }'
```

### High Memory Usage

```bash
# Check resource usage
kubectl top pods -n custom-metrics

# Adjust limits in values.yaml
# Then upgrade:
helm upgrade custom-metrics ./helm
```

## 🎯 Metric Naming Conventions

### Required Prefixes
- `custom_*` - Custom business metrics
- `application_*` - Application-specific metrics
- `business_*` - Business KPIs
- `platform_*` - Platform metrics

### Examples
```
✅ custom_api_requests_total
✅ application_db_connection_pool_size
✅ business_checkout_completed_total
✅ platform_pod_restart_count

❌ my_metric (missing prefix)
❌ test_counter (invalid prefix)
```

### Best Practices
```
counter:  *_total suffix
gauge:    *_current, *_size, *_count
histogram: *_duration_seconds, *_size_bytes
summary:  *_duration_seconds, *_size_bytes
```

## 📊 Cost Model

**Pricing Formula:**
```
Cost = (Cardinality / 100) × $0.36
```

**Rate:** $0.36 per 100 custom metrics

| Cardinality | Calculation | Monthly Cost |
|-------------|-------------|--------------|
| 100 | (100 / 100) × $0.36 | $0.36 |
| 1,000 | (1,000 / 100) × $0.36 | $3.60 |
| 10,000 | (10,000 / 100) × $0.36 | $36.00 |
| 100,000 | (100,000 / 100) × $0.36 | $360.00 |
| 1,000,000 | (1M / 100) × $0.36 | $3,600 |
| 70,000,000 | (70M / 100) × $0.36 | $252,000 |

## 🔐 Default Credentials

### Platform UI
- **Username**: `admin`
- **Password**: `admin`
- **Change in production**: Edit `platform-api` secret

### Grafana (if deployed)
- **Username**: `admin`
- **Password**: `admin123`
- **Change in values.yaml**: `grafana.adminPassword`

## 🛠️ Configuration Files

### values.yaml Key Settings

```yaml
# Conditional deployment
deployPrometheus: true
deployGrafana: true

# Sync interval
platformAPI:
  syncInterval: "30s"  # 10s, 30s, 1m, 5m

# Resources
otelGateway:
  replicas: 2
  resources:
    limits:
      cpu: 500m
      memory: 1Gi

# HPA
hpa:
  otelGateway:
    minReplicas: 2
    maxReplicas: 10
    targetCPUUtilizationPercentage: 70
```

### Environment Variables

```bash
# Platform API
PORT=8080
JWT_SECRET=your-secret
K8S_NAMESPACE=custom-metrics
FILTER_CONFIGMAP_NAME=otel-gateway-filter-rules
SYNC_INTERVAL=30s
```

## 📈 Monitoring Queries

### Prometheus

```promql
# OTel Gateway metrics received rate
rate(otelcol_receiver_accepted_metric_points[5m])

# Metrics sent to Prometheus
rate(otelcol_exporter_sent_metric_points{exporter="prometheus"}[5m])

# Dropped metrics
rate(otelcol_processor_dropped_metric_points[5m])

# Gateway CPU
rate(container_cpu_usage_seconds_total{pod=~"otel-collector-gateway.*"}[5m])

# Custom metrics
custom_api_requests_total
```

### Useful Filters

```promql
# By team
custom_api_requests_total{team="team-1"}

# By service
application_db_connections{service="api-gateway"}

# High cardinality check
count by (__name__) (count_values by (__name__) ("label_value", {__name__=~"custom_.*"})) > 1000
```

## 🔄 Update Workflow

### 1. Update Helm Chart
```bash
# Edit values.yaml or templates
vim helm/values.yaml

# Dry run
helm upgrade custom-metrics ./helm --dry-run

# Apply
helm upgrade custom-metrics ./helm
```

### 2. Update Platform Service
```bash
# Build new images
cd platform-service/backend
docker build -t your-registry/platform-api:v1.1 .

cd ../frontend
docker build -t your-registry/platform-ui:v1.1 .

# Push images
docker push your-registry/platform-api:v1.1
docker push your-registry/platform-ui:v1.1

# Update deployment
kubectl set image deployment/platform-api \
  platform-api=your-registry/platform-api:v1.1 \
  -n custom-metrics
```

### 3. Rollback
```bash
# Rollback Helm
helm rollback custom-metrics -n custom-metrics

# Rollback deployment
kubectl rollout undo deployment/platform-api -n custom-metrics
```

## 📱 Health Endpoints

```bash
# Platform API health
curl http://localhost:8080/health
# Response: {"status":"healthy"}

# Platform API readiness
curl http://localhost:8080/ready
# Response: {"status":"ready"}

# OTel Gateway metrics
curl http://localhost:8888/metrics
```

## 🎨 UI Shortcuts

| Page | URL | Description |
|------|-----|-------------|
| Login | `/` | Admin authentication |
| Dashboard | `/dashboard` | Metrics overview |
| Onboard | `/onboard` | Create new metric |
| Catalog | `/metrics` | View all metrics |

## 📚 Documentation Links

- [Main README](../README.md)
- [Deployment Guide](deployment.md)
- [Configuration Reference](configuration.md)
- [Integration Guide](INTEGRATION.md)
- [Syncer Documentation](SYNCER.md)
- [Architecture Diagram](ARCHITECTURE.md)
- [Code Examples](examples.md)

---

**Need help?** Check the [Troubleshooting](#-troubleshooting) section or review the detailed docs.
