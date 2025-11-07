# Integration Guide: Existing Prometheus/Grafana

This guide shows how to integrate the Custom Metrics Infrastructure with your existing Prometheus and Grafana installations.

## Scenario: You Already Have Prometheus & Grafana

If you already have Prometheus and Grafana running in your Kubernetes cluster, you can deploy only the OpenTelemetry collectors and connect them to your existing monitoring stack.

## 📋 Prerequisites

- Existing Prometheus installation (accessible in cluster)
- Existing Grafana installation (optional)
- Know the service names and namespaces of your existing installations

## 🚀 Deployment Steps

### Step 1: Deploy with Conditional Flags Disabled

Create a custom `values-existing.yaml` file:

```yaml
# Disable deployment of new Prometheus and Grafana
deployPrometheus: false
deployGrafana: false

# Configure existing Prometheus
existingPrometheus:
  enabled: true
  service:
    name: prometheus-server          # Your Prometheus service name
    namespace: monitoring             # Your Prometheus namespace
    port: 9090

# Configure existing Grafana (optional)
existingGrafana:
  enabled: true
  service:
    name: grafana
    namespace: monitoring
    port: 80

# OTel configurations remain the same
namespace: custom-metrics

otelAgent:
  image: otel/opentelemetry-collector-contrib:0.88.0
  resources:
    limits:
      cpu: 200m
      memory: 512Mi
    requests:
      cpu: 100m
      memory: 256Mi

otelGateway:
  image: otel/opentelemetry-collector-contrib:0.88.0
  replicas: 2
  resources:
    limits:
      cpu: 500m
      memory: 1Gi
    requests:
      cpu: 250m
      memory: 512Mi
```

### Step 2: Install the Helm Chart

```bash
helm install custom-metrics ./helm \
  -f values-existing.yaml \
  --namespace custom-metrics \
  --create-namespace
```

Or using command-line flags:

```bash
helm install custom-metrics ./helm \
  --namespace custom-metrics \
  --create-namespace \
  --set deployPrometheus=false \
  --set deployGrafana=false \
  --set existingPrometheus.enabled=true \
  --set existingPrometheus.service.name=prometheus-server \
  --set existingPrometheus.service.namespace=monitoring \
  --set existingPrometheus.service.port=9090
```

### Step 3: Configure Prometheus to Scrape OTel Gateway

#### Option A: Manual Prometheus Configuration

Add this scrape config to your existing Prometheus configuration:

```yaml
scrape_configs:
  # OTel Gateway Metrics
  - job_name: 'otel-gateway'
    kubernetes_sd_configs:
      - role: service
        namespaces:
          names:
            - custom-metrics
    relabel_configs:
      - source_labels: [__meta_kubernetes_service_name]
        action: keep
        regex: otel-collector-gateway
      - source_labels: [__meta_kubernetes_service_label_app]
        action: keep
        regex: otel-collector-gateway
      - source_labels: [__address__]
        target_label: __address__
        replacement: otel-collector-gateway.custom-metrics.svc.cluster.local:9464
    metric_relabel_configs:
      - source_labels: [__name__]
        regex: 'otelcol_.*'
        action: keep

  # Application metrics via OTel
  - job_name: 'applications-via-otel'
    honor_labels: true
    kubernetes_sd_configs:
      - role: service
        namespaces:
          names:
            - custom-metrics
    relabel_configs:
      - source_labels: [__meta_kubernetes_service_label_metrics_source]
        action: keep
        regex: otel
```

Reload Prometheus configuration:
```bash
kubectl rollout restart deployment/prometheus-server -n monitoring
```

#### Option B: Prometheus Operator (ServiceMonitor)

If using Prometheus Operator, create a ServiceMonitor:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: otel-gateway
  namespace: custom-metrics
  labels:
    app: otel-collector-gateway
spec:
  selector:
    matchLabels:
      app: otel-collector-gateway
  endpoints:
  - port: prometheus
    interval: 30s
    path: /metrics
```

Apply the ServiceMonitor:
```bash
kubectl apply -f servicemonitor.yaml
```

### Step 4: Verify Metrics in Prometheus

```bash
# Port-forward to your existing Prometheus
kubectl port-forward -n monitoring svc/prometheus-server 9090:9090

# Open browser to http://localhost:9090
# Run queries:
# - up{job="otel-gateway"}
# - otelcol_receiver_accepted_metric_points
# - otelcol_exporter_sent_metric_points
```

### Step 5: Configure Grafana Dashboards

#### Import OTel Collector Dashboard

1. Login to your Grafana instance
2. Go to **Dashboards** → **Import**
3. Use Dashboard ID: **15983** (OpenTelemetry Collector)
4. Select your Prometheus datasource
5. Click **Import**

#### Create Custom Metrics Dashboard

Create a new dashboard in Grafana with panels:

```json
{
  "dashboard": {
    "title": "Custom Metrics Overview",
    "panels": [
      {
        "title": "Metrics Received",
        "targets": [
          {
            "expr": "rate(otelcol_receiver_accepted_metric_points[5m])"
          }
        ]
      },
      {
        "title": "Metrics Sent to Prometheus",
        "targets": [
          {
            "expr": "rate(otelcol_exporter_sent_metric_points{exporter=\"prometheus\"}[5m])"
          }
        ]
      },
      {
        "title": "Gateway CPU Usage",
        "targets": [
          {
            "expr": "rate(container_cpu_usage_seconds_total{pod=~\"otel-collector-gateway.*\"}[5m])"
          }
        ]
      }
    ]
  }
}
```

## 🔍 Verification Checklist

### 1. Check OTel Pods are Running
```bash
kubectl get pods -n custom-metrics
```

Expected output:
```
NAME                                      READY   STATUS    RESTARTS   AGE
otel-collector-agent-xxxxx                1/1     Running   0          5m
otel-collector-gateway-xxxxxxxxxx-xxxxx   1/1     Running   0          5m
platform-api-xxxxxxxxxx-xxxxx             1/1     Running   0          5m
platform-ui-xxxxxxxxxx-xxxxx              1/1     Running   0          5m
```

### 2. Check OTel Gateway Service
```bash
kubectl get svc -n custom-metrics otel-collector-gateway
```

Should show port 9464 for Prometheus scraping.

### 3. Test Prometheus Scraping
```bash
# From Prometheus UI
up{job="otel-gateway"}  # Should return 1
```

### 4. Check Metrics Flow
```bash
# Gateway received metrics
otelcol_receiver_accepted_metric_points

# Gateway exported metrics
otelcol_exporter_sent_metric_points{exporter="prometheus"}
```

### 5. Test Application Metrics
Send a test metric to OTel Agent:
```bash
# Port-forward to agent
kubectl port-forward -n custom-metrics ds/otel-collector-agent 4318:4318

# Send test metric
curl -X POST http://localhost:4318/v1/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "resourceMetrics": [{
      "scopeMetrics": [{
        "metrics": [{
          "name": "custom_test_metric",
          "unit": "1",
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

Verify in Prometheus:
```promql
custom_test_metric
```

## 🔧 Troubleshooting

### Prometheus Not Scraping OTel Gateway

**Problem**: No metrics appearing in Prometheus

**Solutions**:
1. Check service discovery:
   ```bash
   # In Prometheus UI, go to Status → Service Discovery
   # Look for custom-metrics namespace
   ```

2. Verify network connectivity:
   ```bash
   kubectl run -n monitoring test-pod --image=curlimages/curl -it --rm -- \
     curl http://otel-collector-gateway.custom-metrics.svc.cluster.local:9464/metrics
   ```

3. Check Prometheus logs:
   ```bash
   kubectl logs -n monitoring deployment/prometheus-server | grep otel
   ```

### High Cardinality Warning

**Problem**: Too many metric series

**Solution**: Update filter rules in `configs/filter-rules.yaml`:
```yaml
filters:
  - type: drop
    metric_name_pattern: "high_cardinality_.*"
  - type: keep_last
    metric_name_pattern: "custom_.*"
    max_cardinality: 10000
```

Reapply:
```bash
kubectl apply -f configs/filter-rules.yaml
kubectl rollout restart deployment/otel-collector-gateway -n custom-metrics
```

### Missing Dimensions/Labels

**Problem**: Labels not showing in Prometheus

**Solution**: Check OTel Gateway config for label processing:
```bash
kubectl get configmap -n custom-metrics otel-gateway-config -o yaml
```

Ensure `metricstransform` processor includes:
```yaml
processors:
  metricstransform:
    transforms:
      - include: ".*"
        match_type: regexp
        action: update
        operations:
          - action: add_label
            new_label: cluster
            new_value: prod
```

## 📊 Performance Tuning

### Prometheus Scrape Interval
```yaml
global:
  scrape_interval: 30s  # Reduce for real-time, increase for lower load
```

### OTel Gateway Batching
In `configs/otel-gateway-config.yaml`:
```yaml
processors:
  batch:
    send_batch_size: 1000
    send_batch_max_size: 2000
    timeout: 10s
```

### Resource Limits
Adjust in `values.yaml`:
```yaml
otelGateway:
  resources:
    limits:
      cpu: 1000m      # Increase for high throughput
      memory: 2Gi
```

## 🔗 Additional Resources

- [Prometheus Configuration](https://prometheus.io/docs/prometheus/latest/configuration/configuration/)
- [OpenTelemetry Collector](https://opentelemetry.io/docs/collector/)
- [Grafana Dashboards](https://grafana.com/grafana/dashboards/)
- [ServiceMonitor CRD](https://github.com/prometheus-operator/prometheus-operator/blob/main/Documentation/user-guides/getting-started.md)

## 💡 Best Practices

1. **Use ServiceMonitors**: If running Prometheus Operator, always use ServiceMonitors for automatic discovery
2. **Label Consistency**: Ensure consistent labeling across your metrics
3. **Metric Naming**: Follow Prometheus naming conventions (e.g., `_total` suffix for counters)
4. **Cardinality Management**: Monitor and limit high-cardinality labels
5. **Cost Awareness**: Use the Platform Service to track metric costs before deploying to production

## 📞 Support

For issues specific to this integration:
- Check [Troubleshooting](../README.md#troubleshooting) in main README
- Review [Configuration Guide](configuration.md)
- Submit issues on GitHub

---

**Next Steps**: After successful integration, use the Platform Service UI to onboard and manage your custom metrics with cost estimation!
