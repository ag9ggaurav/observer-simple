#!/bin/bash

# Script to configure existing Prometheus to scrape OTel Gateway

echo "========================================="
echo "Configuring Prometheus Integration"
echo "========================================="
echo ""

# Check if Prometheus Operator is installed
PROMETHEUS_OPERATOR=$(kubectl get crd servicemonitors.monitoring.coreos.com 2>/dev/null)

if [ -z "$PROMETHEUS_OPERATOR" ]; then
    echo "❌ Prometheus Operator not found"
    echo ""
    echo "Your Prometheus installation doesn't use the Operator pattern."
    echo "You'll need to manually add scrape configs to Prometheus."
    echo ""
    echo "Add this to your Prometheus ConfigMap:"
    echo ""
    cat <<'EOF'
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
      - source_labels: [__meta_kubernetes_service_port_name]
        action: keep
        regex: prometheus
EOF
    echo ""
    exit 1
fi

echo "✅ Prometheus Operator detected"
echo ""

# Create ServiceMonitor for OTel Gateway
echo "Creating ServiceMonitor for OTel Gateway..."

cat <<EOF | kubectl apply -f -
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: otel-collector-gateway
  namespace: custom-metrics
  labels:
    app: otel-collector-gateway
    release: prometheus  # Match your Prometheus Operator release label
spec:
  selector:
    matchLabels:
      app: otel-collector-gateway
  endpoints:
  - port: prometheus
    interval: 15s
    path: /metrics
  namespaceSelector:
    matchNames:
      - custom-metrics
EOF

if [ $? -eq 0 ]; then
    echo "✅ ServiceMonitor created successfully"
    echo ""
    echo "Verify with:"
    echo "  kubectl get servicemonitor -n custom-metrics"
    echo ""
    echo "Check Prometheus targets (in Prometheus UI):"
    echo "  http://YOUR_PROMETHEUS_IP:9090/targets"
    echo ""
else
    echo "❌ Failed to create ServiceMonitor"
    echo "You may need to adjust the 'release' label to match your Prometheus installation"
fi

echo "========================================="
