# Helm Deployment Plan for Existing Prometheus/Grafana Setup

## Current Infrastructure Analysis

### ✅ What You Have:
```
Namespace: prometheus (183 days old)
├── Prometheus Operator (kube-prometheus-stack)
│   ├── Prometheus Server: prometheus-kube-prometheus-prometheus (ClusterIP: 10.100.28.107:9090)
│   ├── Grafana: prometheus-grafana (ClusterIP: 10.106.140.158:80)
│   ├── AlertManager: prometheus-kube-prometheus-alertmanager
│   └── Node Exporters, Kube State Metrics, etc.
└── Monitoring: Kubernetes cluster metrics (nodes, pods, containers)
```

### 🆕 What the Helm Chart Will Deploy:
```
Namespace: custom-metrics (NEW)
├── OTel Collector Agent (DaemonSet on all nodes)
│   └── Scrapes DCGM GPU metrics from localhost:9400
├── OTel Collector Gateway (Deployment, 2+ replicas)
│   ├── Receives OTLP metrics from agents and applications
│   ├── Filters metrics based on approved list
│   └── Exposes Prometheus metrics on port 9464
├── Platform API (Deployment)
│   └── Manages metric approvals, projects, teams
└── Platform UI (Deployment)
    └── Web interface for metric onboarding
```

## Integration Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                   EXISTING INFRASTRUCTURE                        │
└─────────────────────────────────────────────────────────────────┘

Namespace: prometheus
┌────────────────────────────────────────────────────────────────┐
│  Grafana (existing)                                             │
│  ├── Existing dashboards for cluster monitoring                │
│  └── NEW: Dashboards for custom metrics (to be added)          │
└────────────────┬───────────────────────────────────────────────┘
                 │ PromQL Queries
                 ▼
┌────────────────────────────────────────────────────────────────┐
│  Prometheus Server (existing)                                   │
│  ├── Existing: Scrapes k8s cluster metrics                     │
│  └── NEW: Scrapes OTel Gateway metrics via ServiceMonitor      │
└────────────────┬───────────────────────────────────────────────┘
                 │ Scrapes /metrics
                 │ (via ServiceMonitor)
                 │
┌────────────────┴───────────────────────────────────────────────┐
│                    NEW INFRASTRUCTURE                           │
└─────────────────────────────────────────────────────────────────┘

Namespace: custom-metrics
┌────────────────────────────────────────────────────────────────┐
│  OTel Gateway (NEW)                                             │
│  ├── Receives: OTLP metrics from agents & apps                 │
│  ├── Filters: Based on approved metrics list                   │
│  └── Exposes: Prometheus metrics on :9464/metrics              │
└────────────────┬───────────────────────────────────────────────┘
                 │
                 │ OTLP Protocol
                 ▼
┌────────────────────────────────────────────────────────────────┐
│  OTel Agents (NEW - DaemonSet on each node)                    │
│  ├── Scrapes DCGM GPU metrics from localhost:9400              │
│  ├── Receives OTLP from applications                           │
│  └── Forwards to OTel Gateway                                  │
└────────────────────────────────────────────────────────────────┘
```

## Required Changes

### ✅ Already Configured:

1. **values.yaml** - Updated to use existing Prometheus/Grafana:
   ```yaml
   deployPrometheus: false
   deployGrafana: false
   existingPrometheus:
     enabled: true
     service:
       name: prometheus-kube-prometheus-prometheus
       namespace: prometheus
       port: 9090
   existingGrafana:
     enabled: true
     service:
       name: prometheus-grafana
       namespace: prometheus
       port: 80
   ```

### 🔧 Changes Needed in Existing Prometheus:

**Option 1: Using Prometheus Operator (RECOMMENDED)**

Run the integration script:
```bash
cd ~/development/observer-simple
chmod +x integrate-prometheus.sh
./integrate-prometheus.sh
```

This creates a **ServiceMonitor** that tells Prometheus to scrape the OTel Gateway.

**Option 2: Manual Configuration**

If not using Prometheus Operator, add this scrape config to your Prometheus:

```yaml
# Edit Prometheus ConfigMap
kubectl edit configmap prometheus-config -n prometheus

# Add this scrape config:
scrape_configs:
  - job_name: 'otel-gateway'
    static_configs:
      - targets: ['otel-collector-gateway.custom-metrics.svc.cluster.local:9464']
        labels:
          namespace: custom-metrics
          component: otel-gateway

  - job_name: 'platform-services'
    kubernetes_sd_configs:
      - role: service
        namespaces:
          names:
            - platform-services
    relabel_configs:
      - source_labels: [__meta_kubernetes_service_name]
        regex: '.*-service'
        action: keep
```

### 📊 Changes Needed in Existing Grafana:

After deployment, you'll need to:

1. **Add Data Source** (if not auto-discovered):
   ```
   Name: OTel-Metrics
   Type: Prometheus
   URL: http://prometheus-kube-prometheus-prometheus.prometheus.svc.cluster.local:9090
   ```

2. **Import Dashboards** for custom metrics:
   - GPU metrics dashboard
   - Custom metrics overview
   - Platform API metrics

## Deployment Steps

### Step 1: Pre-Flight Check
```bash
cd ~/development/observer-simple

# Verify existing services
./check-existing-services.sh

# Expected: Prometheus and Grafana found in 'prometheus' namespace
```

### Step 2: Configure Prometheus Integration
```bash
# Create ServiceMonitor for OTel Gateway
chmod +x integrate-prometheus.sh
./integrate-prometheus.sh

# This creates:
# - ServiceMonitor for otel-gateway
# - ServiceMonitor for platform-services (optional)
```

### Step 3: Deploy Helm Chart
```bash
cd ~/development/observer-simple/helm

# Dry run to verify
helm install observe-platform . --dry-run --debug --namespace custom-metrics

# Deploy
helm install observe-platform . --create-namespace --namespace custom-metrics

# Monitor deployment
kubectl get pods -n custom-metrics -w
```

### Step 4: Verify Integration
```bash
# Check if pods are running
kubectl get pods -n custom-metrics

# Check OTel Gateway is exposing metrics
kubectl port-forward -n custom-metrics svc/otel-collector-gateway 9464:9464
curl http://localhost:9464/metrics

# Check Prometheus is scraping
kubectl port-forward -n prometheus svc/prometheus-kube-prometheus-prometheus 9090:9090
# Open browser: http://localhost:9090/targets
# Look for: otel-gateway target (should be UP)
```

### Step 5: Configure Platform Services
```bash
# Deploy platform services (if not already done)
cd ~/development/observer-simple/platform-service-v2

# Pull latest changes with navigation fixes
git pull origin development

# Rebuild all services
./rebuild-all-services.sh
```

## Data Flow Verification

### Test 1: OTel Gateway Metrics
```bash
# Port-forward to OTel Gateway
kubectl port-forward -n custom-metrics svc/otel-collector-gateway 9464:9464

# Verify Prometheus metrics endpoint
curl http://localhost:9464/metrics | grep otelcol

# Expected output: OTel internal metrics (otelcol_receiver_*, otelcol_exporter_*, etc.)
```

### Test 2: Prometheus Scraping
```bash
# Port-forward to Prometheus
kubectl port-forward -n prometheus svc/prometheus-kube-prometheus-prometheus 9090:9090

# Check targets in browser
# Open: http://localhost:9090/targets
# Look for: custom-metrics/otel-collector-gateway:9464 (should be UP)

# Query OTel metrics
# Open: http://localhost:9090/graph
# Query: otelcol_receiver_accepted_metric_points
```

### Test 3: End-to-End Custom Metric
```bash
# Send a test metric via OTel Gateway
kubectl port-forward -n custom-metrics svc/otel-collector-gateway 4318:4318

# Send test metric
curl -X POST http://localhost:4318/v1/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "resourceMetrics": [{
      "resource": {},
      "scopeMetrics": [{
        "scope": {},
        "metrics": [{
          "name": "custom_test_metric",
          "unit": "1",
          "gauge": {
            "dataPoints": [{
              "timeUnixNano": "1699900000000000000",
              "asDouble": 42.0
            }]
          }
        }]
      }]
    }]
  }'

# Check in Prometheus (after 15-30 seconds)
# Query: custom_test_metric
```

## GPU Metrics Integration

### Prerequisites:
- NVIDIA DCGM Exporter running on each GPU node
- Listening on localhost:9400
- OTel Agent has hostNetwork: true

### Verify GPU Metrics:
```bash
# Check DCGM Exporter on a GPU node
ssh <gpu-node>
curl http://localhost:9400/metrics | grep DCGM

# Expected metrics:
# - DCGM_FI_DEV_GPU_UTIL
# - DCGM_FI_DEV_MEM_COPY_UTIL
# - DCGM_FI_DEV_GPU_TEMP
# - DCGM_FI_DEV_POWER_USAGE
```

### Note on Agent Configuration:
The current agent config needs GPU scraping added. I'll create an updated version.

## Troubleshooting

### Issue 1: ServiceMonitor Not Working
```bash
# Check if Prometheus Operator is managing your Prometheus
kubectl get prometheus -n prometheus

# If not found, use manual scrape config method
```

### Issue 2: OTel Gateway Not Scraped
```bash
# Verify service exists
kubectl get svc -n custom-metrics otel-collector-gateway

# Check if metrics endpoint is accessible
kubectl exec -n prometheus <prometheus-pod> -- wget -O- http://otel-collector-gateway.custom-metrics.svc.cluster.local:9464/metrics
```

### Issue 3: No GPU Metrics
```bash
# Check DCGM Exporter on GPU nodes
kubectl get pods -n <dcgm-namespace>

# Check OTel Agent has hostNetwork
kubectl get ds -n custom-metrics otel-collector-agent -o yaml | grep hostNetwork

# Should be: hostNetwork: true
```

## Rollback Plan

If something goes wrong:

```bash
# Uninstall Helm release
helm uninstall observe-platform -n custom-metrics

# Remove ServiceMonitors
kubectl delete servicemonitor otel-gateway-metrics -n prometheus
kubectl delete servicemonitor platform-services-metrics -n prometheus

# Remove namespace
kubectl delete namespace custom-metrics

# Your existing Prometheus/Grafana remain untouched!
```

## Summary

### What Changes:
✅ New namespace `custom-metrics` created
✅ OTel Gateway deployed (exposes metrics on :9464)
✅ OTel Agents deployed (collect GPU and app metrics)
✅ Prometheus scrapes OTel Gateway via ServiceMonitor
✅ Grafana can query metrics from existing Prometheus

### What Stays the Same:
✅ Existing Prometheus installation (untouched)
✅ Existing Grafana installation (untouched)
✅ Existing cluster monitoring (untouched)
✅ Existing dashboards (untouched)

### Benefits:
✅ No data duplication
✅ Centralized Prometheus for all metrics
✅ Single Grafana for all dashboards
✅ OTel Gateway provides metric filtering
✅ Platform API provides governance

