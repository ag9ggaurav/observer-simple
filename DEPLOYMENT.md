# Deployment Guide - Custom Metrics Infrastructure

## Overview
This guide will deploy the complete observability pipeline including:
- ✅ OpenTelemetry Agent (DaemonSet) - Collects metrics from all nodes
- ✅ OpenTelemetry Gateway (Deployment) - Processes and filters metrics
- ✅ Prometheus - Stores metrics
- ✅ Grafana - Visualizes metrics with dashboards
- ✅ Platform API - Backend service for metrics management
- ✅ Platform UI - Frontend dashboard for onboarding metrics

## Prerequisites

### 1. Kubernetes Cluster
- ✅ You have: Rancher Desktop with K3s (v1.31.4)
- ✅ Verify: `kubectl get nodes`

### 2. Helm 3
```bash
# Check Helm version
helm version

# If not installed (macOS):
brew install helm
```

### 3. Docker
```bash
# Check Docker
docker ps

# Rancher Desktop includes Docker
```

### 4. Storage
- K3s uses local-path provisioner by default
- Check available storage classes:
```bash
kubectl get storageclass
```

---

## Deployment Options

### Option 1: Local Development (Recommended for Testing)

**Best for**: Local development with Rancher Desktop

```bash
# Run the automated deployment script
./deploy-local.sh
```

This will:
1. Build Docker images locally (no registry needed)
2. Create `custom-metrics` namespace
3. Deploy all components
4. Show access instructions

**Time**: ~5-10 minutes

---

### Option 2: Production Deployment

**Best for**: Production or remote registry

```bash
# Set your registry (optional)
export DOCKER_REGISTRY="your-registry.io/your-project"

# Run deployment
./deploy.sh
```

---

## Post-Deployment Verification

### 1. Check Pods Status
```bash
kubectl get pods -n custom-metrics

# Wait for all pods to be Running (may take 2-3 minutes)
kubectl get pods -n custom-metrics -w
```

Expected output:
```
NAME                                          READY   STATUS    RESTARTS
custom-metrics-infra-grafana-xxx              1/1     Running   0
custom-metrics-infra-otel-agent-xxx           1/1     Running   0
custom-metrics-infra-otel-gateway-xxx         1/1     Running   0
custom-metrics-infra-platform-api-xxx         1/1     Running   0
custom-metrics-infra-platform-ui-xxx          1/1     Running   0
custom-metrics-infra-prometheus-xxx           1/1     Running   0
```

### 2. Check Services
```bash
kubectl get svc -n custom-metrics
```

### 3. Check Logs
```bash
# Platform API logs
kubectl logs -n custom-metrics -l app=platform-api -f

# OTel Gateway logs
kubectl logs -n custom-metrics -l app=otel-gateway -f
```

---

## Access the Services

### Method 1: Port Forwarding (Recommended)

#### Grafana Dashboard
```bash
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-grafana 3000:80
```
- URL: http://localhost:3000
- Username: `admin`
- Password: `admin123`

#### Platform UI (Metrics Onboarding)
```bash
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-ui 8081:80
```
- URL: http://localhost:8081
- Login: Any credentials (demo mode)

#### Platform API
```bash
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-api 8080:8080
```
- URL: http://localhost:8080/health

#### Prometheus
```bash
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-prometheus 9090:9090
```
- URL: http://localhost:9090

---

## Testing the Complete Flow

### 1. Access Platform UI
1. Port-forward the UI: `kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-ui 8081:80`
2. Open browser: http://localhost:8081
3. Login with any credentials
4. Click "Smart Observe"

### 2. Onboard a Metric
1. Click "Onboard New Metric"
2. Fill in the form:
   - Name: `custom_test_counter`
   - Description: "Test metric"
   - Type: counter
   - Team: Platform Team
   - Service: API Gateway
3. Click "Calculate Cost"
4. Click "Submit for Approval"

### 3. Verify in Database
```bash
# Exec into API pod
kubectl exec -it -n custom-metrics deployment/custom-metrics-infra-platform-api -- /bin/sh

# Check database
ls -la metrics.db
```

### 4. Approve Metric (Manual or wait for auto-approval)
```bash
# Update metric status to active
kubectl exec -it -n custom-metrics deployment/custom-metrics-infra-platform-api -- /bin/sh
# Inside pod, you can update via API or database
```

### 5. Verify Syncer Updates ConfigMap
```bash
# Check the filter rules ConfigMap
kubectl get configmap -n custom-metrics otel-gateway-filter-rules -o yaml

# Should show your metric in the whitelist
```

### 6. Send Test Metrics
```bash
# Install OTel collector CLI or use curl
# Example: Send metrics to OTel Gateway endpoint
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-otel-gateway 4318:4318

# Send OTLP metrics (see example below)
```

### 7. View in Grafana
1. Access Grafana: http://localhost:3000
2. Go to Explore → Prometheus
3. Query: `custom_test_counter`
4. Should see your metrics!

---

## Monitoring & Debugging

### View All Logs
```bash
# All containers in namespace
kubectl logs -n custom-metrics --all-containers=true -f --max-log-requests=20

# Specific component
kubectl logs -n custom-metrics -l app=platform-api -f
kubectl logs -n custom-metrics -l app=otel-gateway -f
kubectl logs -n custom-metrics -l app=otel-agent -f
```

### Check ConfigMaps
```bash
# OTel Agent config
kubectl get configmap -n custom-metrics otel-agent-config -o yaml

# OTel Gateway config
kubectl get configmap -n custom-metrics otel-gateway-config -o yaml

# Dynamic filter rules
kubectl get configmap -n custom-metrics otel-gateway-filter-rules -o yaml
```

### Describe Pods
```bash
kubectl describe pod -n custom-metrics <pod-name>
```

### Check Events
```bash
kubectl get events -n custom-metrics --sort-by='.lastTimestamp'
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     User/Developer                          │
│                           ↓                                  │
│              ┌────────────────────────┐                      │
│              │   Platform UI (React)   │                     │
│              │   Port 80/8081          │                     │
│              └────────────┬────────────┘                     │
│                           ↓                                  │
│              ┌────────────────────────┐                      │
│              │  Platform API (Go)      │                     │
│              │  - Metrics CRUD         │                     │
│              │  - Cost Calculator      │                     │
│              │  - SQLite DB            │                     │
│              │  - ConfigMap Syncer     │                     │
│              └────────────┬────────────┘                     │
│                           ↓                                  │
│              ┌────────────────────────┐                      │
│              │  OTel Gateway Filter    │                     │
│              │  Rules ConfigMap        │                     │
│              └────────────┬────────────┘                     │
├──────────────────────────────────────────────────────────────┤
│                    Metrics Pipeline                          │
│                                                               │
│  Applications → OTel Agent → OTel Gateway → Prometheus       │
│  (All Nodes)    (DaemonSet)   (Filter)      (Storage)        │
│                                   ↓                           │
│                              Grafana                          │
│                            (Visualization)                    │
└──────────────────────────────────────────────────────────────┘
```

---

## Cleanup

### Remove Entire Deployment
```bash
helm uninstall custom-metrics-infra -n custom-metrics
kubectl delete namespace custom-metrics
```

### Remove Just Platform Components
```bash
helm upgrade custom-metrics-infra ./helm \
  --namespace custom-metrics \
  --reuse-values \
  --set platformAPI.replicaCount=0 \
  --set platformUI.replicaCount=0
```

---

## Troubleshooting

### Pods Not Starting
```bash
# Check pod details
kubectl describe pod -n custom-metrics <pod-name>

# Common issues:
# - Image pull errors: Check imagePullPolicy in values.yaml
# - Resource limits: Adjust resources in values.yaml
# - Storage: Verify StorageClass exists
```

### Database Issues
```bash
# Exec into API pod
kubectl exec -it -n custom-metrics deployment/custom-metrics-infra-platform-api -- /bin/sh

# Check if database exists
ls -la /root/metrics.db

# If missing, restart pod to trigger InitDB
kubectl delete pod -n custom-metrics -l app=platform-api
```

### Syncer Not Updating ConfigMap
```bash
# Check API logs for syncer messages
kubectl logs -n custom-metrics -l app=platform-api | grep -i sync

# Check RBAC permissions
kubectl describe serviceaccount -n custom-metrics platform-api
kubectl describe role -n custom-metrics platform-api
```

### Frontend Can't Connect to Backend
```bash
# Check nginx.conf proxy settings
kubectl exec -it -n custom-metrics deployment/custom-metrics-infra-platform-ui -- cat /etc/nginx/conf.d/default.conf

# Verify service names match
kubectl get svc -n custom-metrics | grep platform-api
```

---

## Next Steps

1. ✅ Deploy the infrastructure
2. ✅ Access Platform UI and onboard metrics
3. ✅ Set up Grafana dashboards
4. ✅ Configure alert rules
5. ✅ Integrate with your applications
6. ✅ Monitor costs and cardinality

---

## Support

For issues or questions:
- Check logs: `kubectl logs -n custom-metrics -l app=platform-api`
- Review ConfigMaps: `kubectl get cm -n custom-metrics`
- Verify RBAC: `kubectl auth can-i --list --namespace=custom-metrics`
