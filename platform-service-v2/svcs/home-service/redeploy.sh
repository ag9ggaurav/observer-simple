#!/bin/bash
set -e

echo "🔨 Rebuilding home-service..."

# Navigate to project root
cd "$(dirname "$0")/../.."

# Build Docker image from project root
echo "📦 Building Docker image..."
docker build -f svcs/home-service/Dockerfile -t home-service:latest .

# Update Kubernetes ConfigMap
echo "🔄 Applying Kubernetes manifests..."
kubectl apply -f k8s/home-service.yaml

# Restart deployment to pick up new image
echo "🔄 Restarting deployment..."
kubectl rollout restart deployment/home-service -n platform-services

# Wait for rollout
echo "⏳ Waiting for rollout to complete..."
kubectl rollout status deployment/home-service -n platform-services --timeout=2m

echo ""
echo "✅ Deployment complete!"
echo ""
kubectl get pods -n platform-services -l app=home-service
