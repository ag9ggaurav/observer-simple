#!/bin/bash
set -e

echo "================================================"
echo "🚀 Deploying Home Service"
echo "================================================"

# Ensure we're in the platform-service-v2 directory
cd "$(dirname "$0")"
pwd

echo ""
echo "📦 Step 1: Building Docker image..."
docker build --no-cache -t home-service:latest -f svcs/home-service/Dockerfile .

if [ $? -ne 0 ]; then
    echo "❌ Docker build failed!"
    exit 1
fi

echo ""
echo "💾 Step 2: Saving and loading image into containerd..."
docker save home-service:latest -o /tmp/home-service.tar
sudo nerdctl --namespace k8s.io load -i /tmp/home-service.tar
rm /tmp/home-service.tar

echo ""
echo "🔧 Step 3: Applying Kubernetes configuration..."
kubectl apply -f k8s/home-service.yaml

echo ""
echo "🔄 Step 4: Deleting pod to force image pull..."
kubectl delete pod -n platform-services -l app=home-service

echo ""
echo "⏳ Step 5: Waiting for new pod to be ready..."
kubectl wait --for=condition=ready pod -n platform-services -l app=home-service --timeout=120s

echo ""
echo "✅ Deployment complete!"
echo ""
kubectl get pods -n platform-services -l app=home-service

echo ""
echo "📋 Checking environment variables in the pod..."
POD_NAME=$(kubectl get pod -n platform-services -l app=home-service -o jsonpath='{.items[0].metadata.name}')
echo "Pod: $POD_NAME"
kubectl exec -n platform-services $POD_NAME -- env | grep -E "(SMART_OBSERVE|GRAFANA|MCP_QUERY)" || echo "⚠️  No service URL environment variables found!"

echo ""
echo "🌐 Service should be available at: http://10.7.254.20:30080"
