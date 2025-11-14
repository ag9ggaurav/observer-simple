#!/bin/bash
# Comprehensive cleanup and restart script
# Removes old containers and restarts all services
# Usage: ./cleanup-and-restart.sh

echo "🧹 Starting comprehensive cleanup and restart..."
echo "================================================"

# Check current pod status
echo ""
echo "📊 Current pod status:"
kubectl get pods -n platform-services

# Force delete all pods
echo ""
echo "🗑️  Force deleting all pods in platform-services namespace..."
kubectl delete pods --all -n platform-services --force --grace-period=0

echo "⏳ Waiting 10 seconds for pods to terminate..."
sleep 10

# Clean up Docker containers
echo ""
echo "🐳 Cleaning up old Docker containers..."
docker ps -a | grep -E 'home-service|smart-observe|mcp-query' | awk '{print $1}' | xargs -r docker rm -f || true

# Clean up Docker images
echo ""
echo "🖼️  Removing old Docker images..."
docker images | grep -E 'home-service|smart-observe|mcp-query' | grep '<none>' | awk '{print $3}' | xargs -r docker rmi -f || true

# Prune unused Docker resources
echo ""
echo "🧼 Pruning unused Docker resources..."
docker system prune -f

# Clean up containerd containers
echo ""
echo "📦 Cleaning up containerd containers..."
sudo crictl ps -a | grep -E 'home-service|smart-observe|mcp-query' | awk '{print $1}' | xargs -r sudo crictl rm || true

# Clean up containerd images
echo ""
echo "🗑️  Removing containerd images..."
sudo crictl images | grep -E 'home-service|smart-observe|mcp-query' | awk '{print $3}' | xargs -r sudo crictl rmi || true

# Restart all deployments
echo ""
echo "♻️  Restarting all deployments..."
kubectl rollout restart deployment/home-service -n platform-services
kubectl rollout restart deployment/smart-observe-service -n platform-services
kubectl rollout restart deployment/mcp-query-service -n platform-services
kubectl rollout restart deployment/grafana -n platform-services

# Wait for deployments
echo ""
echo "⏳ Waiting for all pods to be ready (timeout: 180s)..."
kubectl wait --for=condition=ready pod -l app=home-service -n platform-services --timeout=180s || echo "⚠️  home-service timeout"
kubectl wait --for=condition=ready pod -l app=smart-observe-service -n platform-services --timeout=180s || echo "⚠️  smart-observe timeout"
kubectl wait --for=condition=ready pod -l app=mcp-query-service -n platform-services --timeout=180s || echo "⚠️  mcp-query timeout"

echo ""
echo "📊 Final pod status:"
kubectl get pods -n platform-services -o wide

echo ""
echo "✅ Cleanup and restart complete!"
