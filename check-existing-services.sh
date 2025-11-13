#!/bin/bash

echo "========================================="
echo "Checking Existing Services in Cluster"
echo "========================================="
echo ""

# Check for Prometheus
echo "🔍 Checking for Prometheus..."
PROMETHEUS_SERVICES=$(kubectl get svc --all-namespaces | grep prometheus || echo "")
if [ -z "$PROMETHEUS_SERVICES" ]; then
    echo "   ✅ No Prometheus service found"
    DEPLOY_PROMETHEUS="true"
else
    echo "   ⚠️  Prometheus service(s) found:"
    echo "$PROMETHEUS_SERVICES"
    DEPLOY_PROMETHEUS="false"
fi
echo ""

# Check for Grafana
echo "🔍 Checking for Grafana..."
GRAFANA_SERVICES=$(kubectl get svc --all-namespaces | grep grafana || echo "")
if [ -z "$GRAFANA_SERVICES" ]; then
    echo "   ✅ No Grafana service found"
    DEPLOY_GRAFANA="true"
else
    echo "   ⚠️  Grafana service(s) found:"
    echo "$GRAFANA_SERVICES"
    DEPLOY_GRAFANA="false"
fi
echo ""

# Check for OpenTelemetry Collector
echo "🔍 Checking for OpenTelemetry Collector..."
OTEL_SERVICES=$(kubectl get svc --all-namespaces | grep -E "otel|opentelemetry" || echo "")
if [ -z "$OTEL_SERVICES" ]; then
    echo "   ✅ No OTel Collector service found"
    DEPLOY_OTEL="true"
else
    echo "   ⚠️  OTel Collector service(s) found:"
    echo "$OTEL_SERVICES"
    DEPLOY_OTEL="false"
fi
echo ""

# Check for the namespace
echo "🔍 Checking for 'custom-metrics' namespace..."
NAMESPACE_EXISTS=$(kubectl get namespace custom-metrics 2>/dev/null || echo "")
if [ -z "$NAMESPACE_EXISTS" ]; then
    echo "   ✅ Namespace 'custom-metrics' does not exist"
    CREATE_NAMESPACE="true"
else
    echo "   ⚠️  Namespace 'custom-metrics' already exists"
    CREATE_NAMESPACE="false"
    echo ""
    echo "   Resources in custom-metrics namespace:"
    kubectl get all -n custom-metrics
fi
echo ""

# Check if Helm release exists
echo "🔍 Checking for existing Helm releases..."
HELM_RELEASES=$(helm list --all-namespaces | grep -E "custom-metrics|observe" || echo "")
if [ -z "$HELM_RELEASES" ]; then
    echo "   ✅ No related Helm releases found"
else
    echo "   ⚠️  Existing Helm release(s):"
    echo "$HELM_RELEASES"
fi
echo ""

# Check NodePort availability
echo "🔍 Checking NodePort availability (30317, 30318)..."
NODEPORT_30317=$(kubectl get svc --all-namespaces -o json | jq -r '.items[] | select(.spec.ports[]?.nodePort == 30317) | "\(.metadata.namespace)/\(.metadata.name)"' || echo "")
NODEPORT_30318=$(kubectl get svc --all-namespaces -o json | jq -r '.items[] | select(.spec.ports[]?.nodePort == 30318) | "\(.metadata.namespace)/\(.metadata.name)"' || echo "")

if [ -z "$NODEPORT_30317" ]; then
    echo "   ✅ NodePort 30317 is available"
else
    echo "   ⚠️  NodePort 30317 is in use by: $NODEPORT_30317"
fi

if [ -z "$NODEPORT_30318" ]; then
    echo "   ✅ NodePort 30318 is available"
else
    echo "   ⚠️  NodePort 30318 is in use by: $NODEPORT_30318"
fi
echo ""

# Summary and Recommendations
echo "========================================="
echo "SUMMARY & RECOMMENDATIONS"
echo "========================================="
echo ""

if [ "$DEPLOY_PROMETHEUS" = "false" ] || [ "$DEPLOY_GRAFANA" = "false" ] || [ "$DEPLOY_OTEL" = "false" ]; then
    echo "⚠️  WARNING: Some services already exist in the cluster!"
    echo ""
    echo "Recommendations:"
    echo ""
    
    if [ "$DEPLOY_PROMETHEUS" = "false" ]; then
        echo "📊 Prometheus already exists:"
        echo "   Option 1: Set deployPrometheus: false in values.yaml"
        echo "   Option 2: Configure existingPrometheus settings"
        echo "   Option 3: Remove existing Prometheus first"
        echo ""
    fi
    
    if [ "$DEPLOY_GRAFANA" = "false" ]; then
        echo "📈 Grafana already exists:"
        echo "   Option 1: Set deployGrafana: false in values.yaml"
        echo "   Option 2: Configure existingGrafana settings"
        echo "   Option 3: Remove existing Grafana first"
        echo ""
    fi
    
    if [ "$DEPLOY_OTEL" = "false" ]; then
        echo "🔄 OTel Collector already exists:"
        echo "   Option 1: Review and potentially remove existing OTel setup"
        echo "   Option 2: Modify Helm chart to avoid conflicts"
        echo ""
    fi
    
    if [ ! -z "$NODEPORT_30317" ] || [ ! -z "$NODEPORT_30318" ]; then
        echo "🔌 NodePort conflicts detected:"
        echo "   Option 1: Change NodePort values in values.yaml"
        echo "   Option 2: Remove conflicting services"
        echo ""
    fi
    
    echo "To safely deploy with existing services:"
    echo "   1. Edit helm/values.yaml:"
    echo "      - Set deployPrometheus: false (if Prometheus exists)"
    echo "      - Set deployGrafana: false (if Grafana exists)"
    echo "      - Change NodePort values if conflicts exist"
    echo ""
    echo "   2. Then run: helm install observe-platform ./helm"
    echo ""
else
    echo "✅ SAFE TO DEPLOY!"
    echo ""
    echo "No conflicting services found. You can safely deploy the Helm chart:"
    echo ""
    echo "Commands:"
    echo "   # Dry run (test without deploying):"
    echo "   helm install observe-platform ./helm --dry-run --debug"
    echo ""
    echo "   # Deploy to cluster:"
    echo "   helm install observe-platform ./helm"
    echo ""
    echo "   # Deploy with custom namespace:"
    echo "   helm install observe-platform ./helm --create-namespace --namespace custom-metrics"
    echo ""
fi

echo "========================================="

