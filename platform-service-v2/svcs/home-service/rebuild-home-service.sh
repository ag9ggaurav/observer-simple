#!/bin/bash
# Complete Home Service Rebuild and Deploy

set -e  # Exit on any error

echo "🏠 Complete Home Service Rebuild..."
echo "=================================="

# Navigate to project root (auto-detect from current location)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../../../" && pwd)"
cd "$PROJECT_ROOT" || exit 1
echo "✅ In project directory: $PROJECT_ROOT"

# Pull latest changes
echo ""
echo "📥 Pulling latest code from GitHub..."
git fetch origin
git pull origin development
echo "✅ Code updated"

# Navigate to platform-service-v2 (build context)
cd "$PROJECT_ROOT/platform-service-v2" || exit 1
echo "✅ Build context: $(pwd)"

# Remove old Docker images to force fresh build
echo ""
echo "🗑️  Removing old Docker images..."
docker rmi home-service:latest 2>/dev/null || true
echo "✅ Old images removed"

# Build with no cache to ensure everything is fresh
echo ""
echo "🐳 Building Home Service Docker image (no cache)..."
docker build --no-cache -t home-service:latest -f svcs/home-service/Dockerfile . || {
    echo "❌ Docker build failed!"
    exit 1
}
echo "✅ Docker image built successfully"

# Delete existing pods to force new deployment
echo ""
echo "🔄 Deleting existing pods..."
kubectl delete pods -l app=home-service -n observe-system --grace-period=0 --force 2>/dev/null || true

# Restart deployment
echo ""
echo "♻️  Restarting deployment..."
kubectl rollout restart deployment/home-service -n observe-system

# Wait for rollout
echo ""
echo "⏳ Waiting for new pods to be ready (timeout: 180s)..."
if kubectl wait --for=condition=ready pod -l app=home-service -n observe-system --timeout=180s; then
    echo "✅ Pods are ready"
else
    echo "⚠️  Timeout waiting for pods, checking status..."
fi

# Show pod status
echo ""
echo "📊 Current pod status:"
kubectl get pods -l app=home-service -n observe-system
echo ""
kubectl describe pods -l app=home-service -n observe-system | grep -A 5 "Events:"

# Test the service
echo ""
echo "🧪 Testing Home Service endpoints..."
echo ""
echo "Health check:"
curl -s http://localhost:30080/health | jq . || echo "Health check failed"

echo ""
echo "Logo file test:"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:30080/gruve-logo.svg)
if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Logo file is accessible (HTTP $HTTP_CODE)"
else
    echo "❌ Logo file failed (HTTP $HTTP_CODE)"
fi

# Show logs
echo ""
echo "📋 Recent logs:"
kubectl logs -l app=home-service -n observe-system --tail=20

echo ""
echo "=================================="
echo "✨ Rebuild complete!"
echo ""
echo "🌐 Access points:"
echo "   Home Service: http://10.7.254.20:30080"
echo "   Health Check: http://10.7.254.20:30080/health"
echo "   Gruve Logo:   http://10.7.254.20:30080/gruve-logo.svg"
echo ""
echo "💡 Clear browser cache (Ctrl+Shift+Delete) and refresh!"
echo "=================================="
