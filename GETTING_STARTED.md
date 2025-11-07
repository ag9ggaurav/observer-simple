# Getting Started Guide 🚀

Welcome to the Custom Metrics Infrastructure Platform! This guide will help you get up and running in minutes.

## Prerequisites ✅

Before starting, ensure you have:

- **Kubernetes cluster** (v1.24+) - Minikube, Kind, GKE, EKS, or AKS
- **Helm** (v3.x) - [Install Helm](https://helm.sh/docs/intro/install/)
- **kubectl** - Configured to access your cluster
- **Docker** (optional) - For local development

### Verify Prerequisites

```bash
# Check Kubernetes
kubectl version --client
kubectl cluster-info

# Check Helm
helm version

# Check cluster access
kubectl get nodes
```

## 🎯 Choose Your Deployment Path

### Path 1: Full Stack (Recommended for New Users)
Deploy everything: OTel + Prometheus + Grafana + Platform Service

### Path 2: Existing Monitoring
Integrate with existing Prometheus/Grafana

### Path 3: Local Development
Test locally with Docker Compose

---

## Path 1: Full Stack Deployment 🏗️

**Time**: ~5 minutes

### Step 1: Clone or Navigate to Repository

```bash
cd observe-simple-helm
```

### Step 2: Review Configuration (Optional)

```bash
# View default values
cat helm/values.yaml

# Key settings:
# - deployPrometheus: true
# - deployGrafana: true
# - otelGateway.replicas: 2
# - platformAPI.syncInterval: 30s
```

### Step 3: Deploy with Helm

```bash
# Install everything
helm install custom-metrics ./helm \
  --namespace custom-metrics \
  --create-namespace

# Expected output:
# NAME: custom-metrics
# LAST DEPLOYED: ...
# NAMESPACE: custom-metrics
# STATUS: deployed
```

### Step 4: Wait for Pods to be Ready

```bash
# Watch pods start
kubectl get pods -n custom-metrics -w

# Wait for all to be Running (Ctrl+C to stop watching)
# Expected pods:
# - otel-collector-agent-xxxxx (1 per node - DaemonSet)
# - otel-collector-gateway-xxxxx (2 replicas)
# - platform-api-xxxxx (2 replicas)
# - platform-ui-xxxxx (2 replicas)
# - prometheus-xxxxx (1 replica)
# - grafana-xxxxx (1 replica)
```

### Step 5: Access the Platform UI

```bash
# Port forward to UI
kubectl port-forward -n custom-metrics \
  svc/custom-metrics-infra-platform-ui 3000:80

# Keep this terminal open
```

### Step 6: Open Browser and Login

```
1. Open: http://localhost:3000
2. Username: admin
3. Password: admin
4. Click "Login"
```

### Step 7: Create Your First Metric 🎉

```
1. Click "Metrics Onboarding" in navigation
2. Fill in the form:
   - Name: custom_api_requests_total
   - Type: Counter
   - Description: Total API requests
   - Unit: requests
   - Add Dimension: endpoint = /api/v1/users
   - Add Dimension: method = GET
   - Data Rate: 100 (events/second)
   - Team: Platform Team
   - Service: API Gateway
3. Click "Submit Metric"
4. See cost estimate displayed!
```

### Step 8: Approve the Metric

```
1. Click "Metrics Catalog" in navigation
2. Find your metric in the table
3. Click on the status badge (currently "pending")
4. It changes to "active"
5. ✨ Background syncer automatically updates OTel whitelist!
```

### Step 9: Verify It's Working

```bash
# In a new terminal, check syncer logs
kubectl logs -n custom-metrics -l app=platform-api | grep "Successfully synced"

# Expected output:
# Successfully synced 1 approved metrics to ConfigMap
# Triggered rolling restart of otel-collector-gateway deployment
```

### Step 10: Send Test Metrics

```bash
# Port forward to OTel Agent
kubectl port-forward -n custom-metrics ds/otel-collector-agent 4318:4318

# In new terminal, send test metric
curl -X POST http://localhost:4318/v1/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "resourceMetrics": [{
      "resource": {
        "attributes": [{
          "key": "service.name",
          "value": {"stringValue": "test-app"}
        }]
      },
      "scopeMetrics": [{
        "metrics": [{
          "name": "custom_api_requests_total",
          "description": "Test metric",
          "sum": {
            "dataPoints": [{
              "asDouble": 42,
              "timeUnixNano": "'$(date +%s)000000000'"
            }],
            "aggregationTemporality": 2
          }
        }]
      }]
    }]
  }'
```

### Step 11: View in Prometheus

```bash
# Port forward to Prometheus
kubectl port-forward -n custom-metrics svc/prometheus 9090:9090

# Open: http://localhost:9090
# Query: custom_api_requests_total
# You should see your test metric!
```

### Step 12: View in Grafana

```bash
# Port forward to Grafana
kubectl port-forward -n custom-metrics svc/grafana 3001:80

# Open: http://localhost:3001
# Login: admin / admin123
# Go to Explore → Select Prometheus datasource
# Query: custom_api_requests_total
```

## ✅ Success Checklist

- [ ] All pods are Running
- [ ] Can access Platform UI at http://localhost:3000
- [ ] Can login with admin/admin
- [ ] Created a metric via UI
- [ ] Approved metric (status changed to active)
- [ ] Syncer logs show "Successfully synced"
- [ ] Test metric appears in Prometheus
- [ ] Can view metric in Grafana

**Congratulations! 🎉 Your custom metrics platform is running!**

---

## Path 2: Existing Monitoring Integration 🔧

**Time**: ~10 minutes

If you already have Prometheus and Grafana:

### Step 1: Create Custom Values File

```bash
cat > values-existing.yaml <<EOF
deployPrometheus: false
deployGrafana: false

existingPrometheus:
  enabled: true
  service:
    name: prometheus-server    # Your Prometheus service name
    namespace: monitoring       # Your Prometheus namespace
    port: 9090

existingGrafana:
  enabled: true
  service:
    name: grafana
    namespace: monitoring
    port: 80
EOF
```

### Step 2: Install with Custom Values

```bash
helm install custom-metrics ./helm \
  -f values-existing.yaml \
  --namespace custom-metrics \
  --create-namespace
```

### Step 3: Configure Prometheus Scraping

Add to your Prometheus configuration:

```yaml
scrape_configs:
  - job_name: 'otel-gateway'
    static_configs:
      - targets: ['otel-collector-gateway.custom-metrics.svc.cluster.local:9464']
```

Or if using Prometheus Operator:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: otel-gateway
  namespace: custom-metrics
spec:
  selector:
    matchLabels:
      app: otel-collector-gateway
  endpoints:
  - port: prometheus
    interval: 30s
```

### Step 4: Reload Prometheus

```bash
# If using kubectl
kubectl rollout restart deployment/prometheus-server -n monitoring

# Or send SIGHUP
kubectl exec -n monitoring prometheus-server-0 -- kill -HUP 1
```

### Step 5: Verify in Prometheus

```
1. Open your Prometheus UI
2. Go to Status → Targets
3. Look for otel-gateway job
4. Should show "UP"
```

Continue with Steps 5-12 from Path 1 to access the Platform UI and create metrics.

---

## Path 3: Local Development 💻

**Time**: ~3 minutes

Perfect for testing without Kubernetes:

### Step 1: Navigate to Platform Service

```bash
cd platform-service
```

### Step 2: Start Services

```bash
docker-compose up --build

# Wait for:
# - backend_1  | Starting server on port 8080
# - frontend_1 | nginx started
```

### Step 3: Access Services

```
Frontend: http://localhost:3000
Backend API: http://localhost:8080
Health Check: http://localhost:8080/health
```

### Step 4: Use the Platform

Login and create metrics as described in Path 1, Steps 6-8.

**Note**: ConfigMap syncer will not work (no Kubernetes), but all other features work!

---

## 🎓 Next Steps

### Learn More

1. **[Architecture](docs/ARCHITECTURE.md)** - Understand the system design
2. **[API Reference](docs/QUICKREF.md#-api-endpoints)** - Explore REST API
3. **[Syncer Details](docs/SYNCER.md)** - Deep dive into automatic sync
4. **[Integration Guide](docs/INTEGRATION.md)** - Advanced Prometheus/Grafana setup

### Customize Your Deployment

```bash
# Edit values
vim helm/values.yaml

# Key things to change:
# - platformAPI.jwtSecret (IMPORTANT!)
# - grafana.adminPassword
# - Resource limits
# - Replica counts
# - Sync interval

# Upgrade deployment
helm upgrade custom-metrics ./helm
```

### Send Real Application Metrics

Check out [examples](docs/examples.md) for code in:
- Python (OpenTelemetry SDK)
- Go (OpenTelemetry SDK)
- Node.js (OpenTelemetry SDK)
- Java (Micrometer)

### Monitor Your Platform

```bash
# Watch syncer logs
kubectl logs -n custom-metrics -l app=platform-api -f | grep sync

# Check HPA status
kubectl get hpa -n custom-metrics

# View resource usage
kubectl top pods -n custom-metrics
```

---

## 🆘 Troubleshooting

### Pods Not Starting

```bash
# Check pod status
kubectl get pods -n custom-metrics

# Describe problem pod
kubectl describe pod -n custom-metrics POD_NAME

# Common issues:
# - ImagePullBackOff: Check image names in values.yaml
# - CrashLoopBackOff: Check logs
# - Pending: Check resource availability
```

### Can't Access UI

```bash
# Check service
kubectl get svc -n custom-metrics custom-metrics-infra-platform-ui

# Verify port-forward
lsof -i :3000

# Try different port
kubectl port-forward -n custom-metrics \
  svc/custom-metrics-infra-platform-ui 8080:80
```

### Login Not Working

```
1. Check browser console (F12)
2. Verify backend is running:
   curl http://localhost:8080/health
3. Check CORS settings
4. Clear browser cache and try again
```

### Syncer Not Working

```bash
# Check logs
kubectl logs -n custom-metrics -l app=platform-api | grep syncer

# Should see:
# "ConfigMap syncer started (interval: 30s)"

# If not, check RBAC:
kubectl describe role platform-api -n custom-metrics
kubectl describe rolebinding platform-api -n custom-metrics
```

### Metrics Not in Prometheus

```bash
# 1. Check OTel Gateway logs
kubectl logs -n custom-metrics -l app=otel-collector-gateway | grep -i error

# 2. Check Prometheus is scraping
kubectl port-forward -n custom-metrics svc/prometheus 9090:9090
# Open http://localhost:9090/targets

# 3. Test OTel endpoint
kubectl port-forward -n custom-metrics svc/otel-collector-gateway 9464:9464
curl http://localhost:9464/metrics | grep custom
```

---

## 📞 Getting Help

- **Documentation**: Check [docs/](docs/) folder
- **Logs**: Always start with `kubectl logs`
- **Status**: Use `kubectl describe` and `kubectl get events`
- **Quick Ref**: [docs/QUICKREF.md](docs/QUICKREF.md)

---

## 🎯 Quick Command Reference

```bash
# Deploy
helm install custom-metrics ./helm --create-namespace -n custom-metrics

# Access UI
kubectl port-forward -n custom-metrics svc/custom-metrics-infra-platform-ui 3000:80

# Check status
kubectl get pods -n custom-metrics

# View logs
kubectl logs -n custom-metrics -l app=platform-api -f

# Upgrade
helm upgrade custom-metrics ./helm

# Uninstall
helm uninstall custom-metrics -n custom-metrics
kubectl delete namespace custom-metrics
```

---

**Ready to manage your custom metrics?** Follow Path 1 and you'll be running in 5 minutes! 🚀
