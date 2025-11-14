#!/bin/bash
# Home Service Update Script

echo "🏠 Updating Home Service..."

# Navigate to project root
cd /home/abishek/observe-simple || exit 1

# Pull latest changes
echo "📥 Pulling latest code..."
git pull origin development

# Navigate to platform-service-v2
cd platform-service-v2 || exit 1

# Build home service (from platform-service-v2 directory as context)
echo "🐳 Building Home Service Docker image..."
docker build -t home-service:latest -f svcs/home-service/Dockerfile . || exit 1

# Restart Kubernetes deployment
echo "♻️  Restarting Home Service deployment..."
kubectl rollout restart deployment/home-service -n observe-system

# Wait for rollout to complete
echo "⏳ Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -l app=home-service -n observe-system --timeout=120s

# Check pod status
echo "✅ Deployment status:"
kubectl get pods -l app=home-service -n observe-system

# Test endpoint
echo ""
echo "🧪 Testing Home Service endpoint..."
curl -s http://localhost:30080/health | jq .

echo ""
echo "✨ Update complete! Access Home Service at: http://10.7.254.20:30080"
echo "   The Gruve logo should now load correctly!"
