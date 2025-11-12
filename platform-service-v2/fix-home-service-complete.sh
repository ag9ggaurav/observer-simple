#!/bin/bash
set -e

echo "================================================"
echo "🔧 Complete Fix for Home Service Redirect Issue"
echo "================================================"

cd ~/development/observer-simple/platform-service-v2

echo ""
echo "Step 1: Applying updated Kubernetes configuration with environment variables..."
kubectl apply -f k8s/home-service.yaml

echo ""
echo "Step 2: Rebuilding Docker image with latest code..."
docker build --no-cache -t home-service:latest -f svcs/home-service/Dockerfile .

echo ""
echo "Step 3: Loading image into containerd..."
docker save home-service:latest -o /tmp/home-service.tar
sudo nerdctl --namespace k8s.io load -i /tmp/home-service.tar
rm /tmp/home-service.tar

echo ""
echo "Step 4: Force deleting the pod to use new image and ConfigMap..."
kubectl delete pod -n platform-services -l app=home-service

echo ""
echo "Step 5: Waiting for new pod to be ready..."
kubectl wait --for=condition=ready pod -n platform-services -l app=home-service --timeout=120s

echo ""
echo "✅ Deployment complete!"
echo ""

# Get the new pod name
POD_NAME=$(kubectl get pod -n platform-services -l app=home-service -o jsonpath='{.items[0].metadata.name}')

echo "📦 New Pod: $POD_NAME"
echo ""

echo "🔧 Verifying environment variables:"
kubectl exec -n platform-services $POD_NAME -- env | grep -E "(SMART_OBSERVE|GRAFANA|MCP_QUERY)" || echo "⚠️ WARNING: Service URL environment variables NOT FOUND!"

echo ""
echo "🌐 Testing /api/v1/services endpoint:"
kubectl exec -n platform-services $POD_NAME -- wget -qO- http://localhost:8080/api/v1/services 2>/dev/null

echo ""
echo ""
echo "✨ Access the service at: http://10.7.254.20:30080/services"
echo ""
