#!/bin/bash
# Quick script to pull latest code and rebuild MCP Query Service

set -e

echo "📥 Pulling latest code..."
cd ~/development/observer-simple
git pull origin development

echo "🔨 Building MCP Query Service..."
cd platform-service-v2/svcs/mcp-query-service
nerdctl build -t mcp-query-service:latest .

echo "📦 Loading image to containerd..."
# Image is already loaded via nerdctl build

echo "🔄 Applying updated k8s config..."
kubectl apply -f ~/development/observer-simple/platform-service-v2/k8s/mcp-query-service.yaml

echo "♻️  Restarting MCP Query Service pod..."
kubectl delete pod -l app=mcp-query-service -n platform-services

echo "⏳ Waiting for pod to be ready..."
kubectl wait --for=condition=ready pod -l app=mcp-query-service -n platform-services --timeout=180s

echo "✅ MCP Query Service updated successfully!"
echo ""
echo "🌐 Access at: http://10.7.254.20:30082"
echo ""
echo "📊 Check status:"
echo "  kubectl get pods -n platform-services"
echo "  kubectl logs -f deployment/mcp-query-service -n platform-services"
