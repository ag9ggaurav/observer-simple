#!/bin/bash
# Rebuild and deploy all services (home, smart-observe, mcp-query)
# Usage: ./rebuild-all-services.sh

set -e

echo "========================================"
echo "🚀 Rebuilding ALL Services"
echo "========================================"

cd ~/development/observer-simple/platform-service-v2

# Generate unique tag
IMAGE_TAG="v$(date +%Y%m%d-%H%M%S)"
echo "📌 Using image tag: $IMAGE_TAG"

echo ""
echo "📦 Building Home Service..."
docker build --no-cache -t home-service:$IMAGE_TAG -t home-service:latest -f svcs/home-service/Dockerfile .
docker save home-service:$IMAGE_TAG -o /tmp/home-service.tar
sudo nerdctl --namespace k8s.io load -i /tmp/home-service.tar
rm /tmp/home-service.tar

echo ""
echo "📦 Building Smart Observe Service..."
docker build --no-cache -t smart-observe-service:$IMAGE_TAG -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .
docker save smart-observe-service:$IMAGE_TAG -o /tmp/smart-observe.tar
sudo nerdctl --namespace k8s.io load -i /tmp/smart-observe.tar
rm /tmp/smart-observe.tar

echo ""
echo "📦 Building MCP Query Service..."
docker build --no-cache -t mcp-query-service:$IMAGE_TAG -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .
docker save mcp-query-service:$IMAGE_TAG -o /tmp/mcp-query.tar
sudo nerdctl --namespace k8s.io load -i /tmp/mcp-query.tar
rm /tmp/mcp-query.tar

echo ""
echo "🗑️  Force deleting all pods..."
kubectl delete pods --all -n platform-services --force --grace-period=0

echo ""
echo "⏳ Waiting for pods to be ready..."
sleep 10
kubectl wait --for=condition=ready pod -n platform-services --all --timeout=180s

echo ""
echo "✅ All services rebuilt and deployed!"
echo ""
kubectl get pods -n platform-services

echo ""
echo "🌐 Service URLs:"
echo "   Home Service:        http://10.7.254.20:30080"
echo "   Smart Observe:       http://10.7.254.20:30081"
echo "   MCP Query:           http://10.7.254.20:30082"
echo "   Grafana:             http://10.7.254.20:30083"
echo "   System Diagram:      http://10.7.254.20:30080/system-diagram"
