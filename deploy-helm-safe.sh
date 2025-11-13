#!/bin/bash

# Safe deployment script for Helm chart with existing Prometheus/Grafana

echo "========================================="
echo "Deploying Observe Platform (Safe Mode)"
echo "========================================="
echo ""
echo "Using existing Prometheus and Grafana installations"
echo ""

# Step 1: Validate configuration
echo "Step 1: Validating Helm chart..."
helm lint ./helm
if [ $? -ne 0 ]; then
    echo "❌ Helm chart validation failed"
    exit 1
fi
echo "✅ Helm chart is valid"
echo ""

# Step 2: Dry run
echo "Step 2: Running dry-run to test deployment..."
helm install observe-platform ./helm --dry-run --debug > /tmp/helm-dry-run.log 2>&1
if [ $? -ne 0 ]; then
    echo "❌ Dry-run failed. Check /tmp/helm-dry-run.log for details"
    tail -n 50 /tmp/helm-dry-run.log
    exit 1
fi
echo "✅ Dry-run successful"
echo ""

# Step 3: Create namespace
echo "Step 3: Creating namespace..."
kubectl create namespace custom-metrics --dry-run=client -o yaml | kubectl apply -f -
echo "✅ Namespace ready"
echo ""

# Step 4: Deploy Helm chart
echo "Step 4: Deploying Helm chart..."
helm install observe-platform ./helm \
    --namespace custom-metrics \
    --timeout 10m \
    --wait

if [ $? -ne 0 ]; then
    echo "❌ Deployment failed"
    echo ""
    echo "Checking pod status:"
    kubectl get pods -n custom-metrics
    echo ""
    echo "Checking events:"
    kubectl get events -n custom-metrics --sort-by='.lastTimestamp' | tail -20
    exit 1
fi

echo "✅ Helm chart deployed successfully"
echo ""

# Step 5: Verify deployment
echo "Step 5: Verifying deployment..."
echo ""

echo "Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -l app=otel-collector-gateway -n custom-metrics --timeout=300s
kubectl wait --for=condition=ready pod -l app=otel-collector-agent -n custom-metrics --timeout=300s

echo ""
echo "Pod Status:"
kubectl get pods -n custom-metrics
echo ""

echo "Service Status:"
kubectl get svc -n custom-metrics
echo ""

# Step 6: Configure Prometheus integration
echo "Step 6: Configuring Prometheus integration..."
./configure-prometheus-integration.sh
echo ""

# Step 7: Get access information
echo "========================================="
echo "DEPLOYMENT SUCCESSFUL! 🎉"
echo "========================================="
echo ""

echo "📊 OTel Gateway (NodePort):"
echo "   OTLP gRPC: http://$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[0].address}'):30317"
echo "   OTLP HTTP: http://$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[0].address}'):30318"
echo "   Metrics:   http://$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[0].address}'):30318/metrics"
echo ""

echo "📈 Existing Grafana:"
GRAFANA_IP=$(kubectl get svc prometheus-grafana -n prometheus -o jsonpath='{.spec.clusterIP}')
echo "   Internal: http://$GRAFANA_IP"
echo "   Port-forward: kubectl port-forward svc/prometheus-grafana -n prometheus 3000:80"
echo "   Then access: http://localhost:3000"
echo ""

echo "📊 Existing Prometheus:"
PROM_IP=$(kubectl get svc prometheus-kube-prometheus-prometheus -n prometheus -o jsonpath='{.spec.clusterIP}')
echo "   Internal: http://$PROM_IP:9090"
echo "   Port-forward: kubectl port-forward svc/prometheus-kube-prometheus-prometheus -n prometheus 9090:9090"
echo "   Then access: http://localhost:9090"
echo ""

echo "🔧 Platform Services (deployed separately):"
echo "   Home Service:        http://$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[0].address}'):30080"
echo "   Smart Observe:       http://$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[0].address}'):30081"
echo "   MCP Query Service:   http://$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[0].address}'):30082"
echo ""

echo "📝 Next Steps:"
echo "   1. Configure Prometheus to scrape OTel Gateway (ServiceMonitor created)"
echo "   2. Access Grafana and add OTel metrics dashboards"
echo "   3. Test metric submission to OTel Gateway"
echo "   4. Deploy/rebuild platform services if needed"
echo ""

echo "🔍 Useful Commands:"
echo "   kubectl get all -n custom-metrics"
echo "   kubectl logs -n custom-metrics -l app=otel-collector-gateway --tail=50"
echo "   kubectl logs -n custom-metrics -l app=otel-collector-agent --tail=50"
echo "   helm status observe-platform -n custom-metrics"
echo ""

echo "========================================="
