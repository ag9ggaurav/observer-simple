#!/bin/bash
# Simple script to fix and deploy MCP Query Service without LLM

set -e

echo "🧹 Cleaning up failed LLM pods..."
kubectl delete namespace llm-services --ignore-not-found=true

echo "📥 Pulling latest code..."
cd ~/development/observer-simple
git pull origin development

echo "🔨 Building MCP Query Service..."
cd platform-service-v2/svcs/mcp-query-service
nerdctl build -t mcp-query-service:latest .

echo "📦 Applying k8s config..."
kubectl apply -f ~/development/observer-simple/platform-service-v2/k8s/mcp-query-service.yaml

echo "♻️  Restarting MCP pod..."
kubectl delete pod -l app=mcp-query-service -n platform-services 2>/dev/null || true

echo "⏳ Waiting for pod to be ready..."
kubectl wait --for=condition=ready pod -l app=mcp-query-service -n platform-services --timeout=180s

echo ""
echo "✅ MCP Query Service deployed successfully!"
echo ""
echo "🌐 Access at: http://10.7.254.20:30082"
echo ""
echo "📊 Check status:"
echo "  kubectl get pods -n platform-services"
echo "  kubectl logs -f deployment/mcp-query-service -n platform-services"
echo ""
echo "ℹ️  Note: LLM features are disabled. Natural language queries won't work yet."
echo "   You can enable LLM later by deploying Ollama separately."
