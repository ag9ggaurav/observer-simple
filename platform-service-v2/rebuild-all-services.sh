#!/bin/bash
set -e

echo "================================================"
echo "🚀 Rebuilding Smart Observe & MCP Query Services"
echo "================================================"

cd ~/development/observer-simple/platform-service-v2

echo ""
echo "📦 Building Smart Observe Service..."
docker build --no-cache -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .
docker save smart-observe-service:latest -o /tmp/smart-observe.tar
sudo nerdctl --namespace k8s.io load -i /tmp/smart-observe.tar
rm /tmp/smart-observe.tar

echo ""
echo "📦 Building MCP Query Service..."
docker build --no-cache -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .
docker save mcp-query-service:latest -o /tmp/mcp-query.tar
sudo nerdctl --namespace k8s.io load -i /tmp/mcp-query.tar
rm /tmp/mcp-query.tar

echo ""
echo "🔄 Restarting all pods..."
kubectl delete pods --all -n platform-services

echo ""
echo "⏳ Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -n platform-services --all --timeout=180s

echo ""
echo "✅ All services rebuilt and deployed!"
echo ""
kubectl get pods -n platform-services

echo ""
echo "🌐 Service URLs:"
echo "   Home Service:        http://10.7.254.20:30080/services"
echo "   Smart Observe:       http://10.7.254.20:30081/"
echo "   MCP Query:           http://10.7.254.20:30082/"
echo ""
