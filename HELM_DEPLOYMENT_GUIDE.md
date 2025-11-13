# Helm Deployment Guide - Observe Platform

## Pre-Deployment Checklist

### Step 1: Check Existing Services

Run the check script on k8s-master:
```bash
cd ~/development/observer-simple
chmod +x check-existing-services.sh
./check-existing-services.sh
```

This will identify:
- Existing Prometheus installations
- Existing Grafana installations
- Existing OpenTelemetry Collectors
- NodePort conflicts (30317, 30318)
- Namespace conflicts

### Step 2: Review Helm Chart Configuration

The Helm chart will deploy:
- **OTel Agent** (DaemonSet on all nodes)
- **OTel Gateway** (Deployment with HPA, 2+ replicas)
- **Prometheus** (Optional, controlled by deployPrometheus flag)
- **Grafana** (Optional, controlled by deployGrafana flag)
- **Platform API** (Backend for metric management)
- **Platform UI** (Frontend dashboard)

### Step 3: Configure values.yaml

Edit `helm/values.yaml` based on your environment:

```yaml
# If Prometheus already exists:
deployPrometheus: false
existingPrometheus:
  enabled: true
  service:
    name: prometheus-server
    namespace: monitoring
    port: 9090

# If Grafana already exists:
deployGrafana: false
existingGrafana:
  enabled: true
  service:
    name: grafana
    namespace: monitoring
    port: 80

# NodePort configuration (change if conflicts exist):
services:
  otelGateway:
    type: NodePort
    nodePorts:
      grpc: 30317  # Change if port is in use
      http: 30318  # Change if port is in use
```

## Deployment Options

### Option 1: Fresh Deployment (No Existing Services)

```bash
cd ~/development/observer-simple/helm

# 1. Dry run to validate
helm install observe-platform . --dry-run --debug

# 2. Deploy
helm install observe-platform . --create-namespace

# 3. Verify deployment
kubectl get all -n custom-metrics
kubectl get svc -n custom-metrics
```

### Option 2: Deploy with Existing Prometheus/Grafana

```bash
cd ~/development/observer-simple/helm

# 1. Edit values.yaml
# Set deployPrometheus: false and/or deployGrafana: false

# 2. Validate
helm install observe-platform . --dry-run --debug

# 3. Deploy
helm install observe-platform . --create-namespace

# 4. Verify
kubectl get all -n custom-metrics
```

### Option 3: Deploy to Custom Namespace

```bash
# Deploy to different namespace
helm install observe-platform . \
  --create-namespace \
  --namespace my-observability \
  --set namespace=my-observability
```

### Option 4: Deploy with Custom Values

```bash
# Create custom values file
cat > custom-values.yaml <<EOF
namespace: custom-metrics

deployPrometheus: false
deployGrafana: false

services:
  otelGateway:
    type: NodePort
    nodePorts:
      grpc: 31317  # Different port
      http: 31318  # Different port

grafana:
  adminPassword: MySecurePassword123

otelGateway:
  replicas: 3  # More replicas
EOF

# Deploy with custom values
helm install observe-platform . -f custom-values.yaml
```

## Post-Deployment Verification

### Check Pod Status
```bash
kubectl get pods -n custom-metrics

# Expected output:
# NAME                                     READY   STATUS    RESTARTS
# otel-collector-agent-xxxxx              1/1     Running   0
# otel-collector-gateway-xxxxx            1/1     Running   0
# platform-api-xxxxx                      1/1     Running   0
# platform-ui-xxxxx                       1/1     Running   0
# prometheus-xxxxx                        1/1     Running   0  (if deployed)
# grafana-xxxxx                           1/1     Running   0  (if deployed)
```

### Check Services
```bash
kubectl get svc -n custom-metrics

# Expected output:
# NAME                       TYPE           PORT(S)
# otel-collector-agent       ClusterIP      4317/TCP,4318/TCP
# otel-collector-gateway     NodePort       4317:30317/TCP,4318:30318/TCP
# platform-api               ClusterIP      8080/TCP
# platform-ui                LoadBalancer   80:xxxxx/TCP
# prometheus                 ClusterIP      9090/TCP  (if deployed)
# grafana                    LoadBalancer   80:xxxxx/TCP  (if deployed)
```

### Access Services

1. **Platform UI**: 
   ```bash
   kubectl get svc platform-ui -n custom-metrics
   # Access via LoadBalancer IP or NodePort
   ```

2. **Grafana** (if deployed):
   ```bash
   kubectl get svc grafana -n custom-metrics
   # Default credentials: admin/admin123 (change in values.yaml)
   ```

3. **OTel Gateway**:
   ```bash
   # Already accessible via NodePort 30317/30318
   # Test: curl http://NODE_IP:30318/v1/metrics
   ```

## Troubleshooting

### Pods Not Starting
```bash
# Check pod logs
kubectl logs -n custom-metrics <pod-name>

# Check events
kubectl get events -n custom-metrics --sort-by='.lastTimestamp'

# Describe pod for detailed status
kubectl describe pod -n custom-metrics <pod-name>
```

### NodePort Conflicts
```bash
# Find what's using the port
kubectl get svc --all-namespaces | grep -E "30317|30318"

# Change ports in values.yaml or delete conflicting service
kubectl delete svc <conflicting-service> -n <namespace>
```

### Storage Issues
```bash
# Check PVCs
kubectl get pvc -n custom-metrics

# Check StorageClass
kubectl get storageclass

# If no default StorageClass, specify in values.yaml:
# prometheus.storage.storageClass: "your-storage-class"
```

## Upgrade Existing Deployment

```bash
# Update values.yaml with new settings
helm upgrade observe-platform . -f helm/values.yaml

# Force recreate pods
helm upgrade observe-platform . --recreate-pods

# Rollback if needed
helm rollback observe-platform
```

## Uninstall

```bash
# Remove Helm release (keeps PVCs)
helm uninstall observe-platform -n custom-metrics

# Remove namespace and all resources
kubectl delete namespace custom-metrics

# Remove PVCs manually if needed
kubectl get pvc -n custom-metrics
kubectl delete pvc <pvc-name> -n custom-metrics
```

## Important Notes

⚠️ **Before deploying:**
1. Run `check-existing-services.sh` to detect conflicts
2. Review and edit `values.yaml` according to your environment
3. Do a dry-run first: `helm install --dry-run --debug`
4. Make sure NodePorts 30317, 30318 are available (or change them)

⚠️ **Storage:**
- Prometheus requires persistent storage (default: 50Gi)
- Grafana requires persistent storage (default: 10Gi)
- Ensure your cluster has a StorageClass configured

⚠️ **Security:**
- Change default Grafana password in production
- Update JWT secret for platform-api
- Configure TLS certificates for production

⚠️ **Integration with Existing Services:**
- The Helm chart is designed to work with or without existing Prometheus/Grafana
- Platform services (home-service, smart-observe-service, mcp-query-service) are deployed separately via kubectl
- This Helm chart focuses on the observability infrastructure (OTel, Prometheus, Grafana)

