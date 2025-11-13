#!/bin/bash

# Integration Script: Configure Existing Prometheus to Scrape OTel Gateway
# This script adds scrape configs to your existing Prometheus instance

echo "=========================================="
echo "Prometheus Integration Configuration"
echo "=========================================="
echo ""

# Check if Prometheus exists
PROMETHEUS_NS="prometheus"
PROMETHEUS_SVC="prometheus-kube-prometheus-prometheus"

echo "🔍 Checking existing Prometheus..."
kubectl get svc -n $PROMETHEUS_NS $PROMETHEUS_SVC &>/dev/null
if [ $? -ne 0 ]; then
    echo "❌ Prometheus service not found in namespace: $PROMETHEUS_NS"
    echo "   Expected service: $PROMETHEUS_SVC"
    exit 1
fi

echo "✅ Found Prometheus: $PROMETHEUS_NS/$PROMETHEUS_SVC"
echo ""

# Create ServiceMonitor for OTel Gateway
echo "📝 Creating ServiceMonitor for OTel Gateway..."

cat <<EOF | kubectl apply -f -
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: otel-gateway-metrics
  namespace: prometheus
  labels:
    app: otel-collector-gateway
    release: prometheus  # Important: matches Prometheus Operator label selector
spec:
  namespaceSelector:
    matchNames:
      - custom-metrics
  selector:
    matchLabels:
      app: otel-collector-gateway
  endpoints:
    - port: prometheus
      interval: 15s
      path: /metrics
      scheme: http
EOF

if [ $? -eq 0 ]; then
    echo "✅ ServiceMonitor created successfully"
else
    echo "❌ Failed to create ServiceMonitor"
    echo ""
    echo "Note: If you're not using Prometheus Operator, you'll need to"
    echo "      manually add scrape configs to Prometheus ConfigMap."
    echo ""
    echo "Alternative: Create a manual scrape config:"
    echo ""
    cat <<'SCRAPE'
# Add this to your Prometheus configuration:
scrape_configs:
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
        regex: ([^:]+)(?::\d+)?
        replacement: ${1}:9464
      - source_labels: [__meta_kubernetes_namespace]
        target_label: namespace
      - source_labels: [__meta_kubernetes_service_name]
        target_label: service
SCRAPE
fi

echo ""

# Create ServiceMonitor for Platform Services (if deployed)
echo "📝 Creating ServiceMonitor for Platform Services..."

cat <<EOF | kubectl apply -f -
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: platform-services-metrics
  namespace: prometheus
  labels:
    release: prometheus
spec:
  namespaceSelector:
    matchNames:
      - platform-services
  selector:
    matchLabels:
      component: backend
  endpoints:
    - port: http
      interval: 30s
      path: /api/v1/metrics
      scheme: http
EOF

if [ $? -eq 0 ]; then
    echo "✅ ServiceMonitor for platform-services created"
else
    echo "⚠️  Could not create ServiceMonitor for platform-services (may not exist yet)"
fi

echo ""

# Verify ServiceMonitors
echo "🔍 Verifying ServiceMonitors..."
kubectl get servicemonitors -n prometheus | grep -E "otel-gateway|platform-services"

echo ""
echo "=========================================="
echo "INTEGRATION COMPLETE"
echo "=========================================="
echo ""
echo "Next Steps:"
echo "1. Deploy the Helm chart with deployPrometheus: false"
echo "2. Wait 1-2 minutes for Prometheus to discover the new targets"
echo "3. Check Prometheus targets:"
echo "   kubectl port-forward -n prometheus svc/prometheus-kube-prometheus-prometheus 9090:9090"
echo "   Open: http://localhost:9090/targets"
echo ""
echo "Expected Targets:"
echo "  • otel-gateway (custom-metrics/otel-collector-gateway:9464)"
echo "  • platform-services (platform-services/*-service:8080)"
echo ""

