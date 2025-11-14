#!/bin/bash
# Quick MCP Service Update Script

echo "🔄 Updating MCP Query Service..."

# Navigate to project (auto-detect from current location)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../../" && pwd)"
cd "$PROJECT_ROOT" || exit 1
echo "✅ In project directory: $PROJECT_ROOT"

# Pull latest changes
echo "📥 Pulling latest code..."
git pull origin development

# Navigate to service directory
cd "$PROJECT_ROOT/platform-service-v2/svcs/mcp-query-service" || exit 1

# Rebuild Docker image
echo "🐳 Building Docker image..."
docker build -t mcp-query-service:latest . || exit 1

# Restart Kubernetes deployment
echo "♻️  Restarting Kubernetes deployment..."
kubectl rollout restart deployment/mcp-query-service -n observe-system

# Wait for rollout to complete
echo "⏳ Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -l app=mcp-query-service -n observe-system --timeout=120s

# Check pod status
echo "✅ Deployment status:"
kubectl get pods -l app=mcp-query-service -n observe-system

# Test MCP endpoint
echo ""
echo "🧪 Testing MCP endpoint..."
curl -s http://localhost:30082/api/v1/mcp/info | jq .

echo ""
echo "✨ Update complete! Access UI at: http://10.7.254.20:30082/mcp"
