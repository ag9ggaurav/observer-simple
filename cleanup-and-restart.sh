#!/bin/bash
# Comprehensive Cleanup and Restart Script for Observe Platform

echo "🧹 Starting comprehensive cleanup and restart..."
echo "================================================"

# Check current pod status
echo ""
echo "📊 Current pod status:"
kubectl get pods -n platform-services

# Force delete all pods to ensure fresh start
echo ""
echo "🗑️  Force deleting all pods in platform-services namespace..."
kubectl delete pods --all -n platform-services --force --grace-period=0

echo "⏳ Waiting 10 seconds for pods to terminate..."
sleep 10

# Clean up old Docker containers
echo ""
echo "🐳 Cleaning up old Docker containers..."
docker ps -a | grep -E 'home-service|smart-observe|mcp-query' | awk '{print $1}' | xargs -r docker rm -f || true

# Clean up old Docker images
echo ""
echo "🖼️  Removing old Docker images..."
docker images | grep -E 'home-service|smart-observe|mcp-query' | grep '<none>' | awk '{print $3}' | xargs -r docker rmi -f || true

# Prune unused Docker resources
echo ""
echo "🧼 Pruning unused Docker resources..."
docker system prune -f

# Check containerd containers
echo ""
echo "📦 Checking containerd containers..."
crictl ps -a | grep -E 'home-service|smart-observe|mcp-query' || echo "No old containerd containers found"

# Clean up containerd containers using crictl (requires sudo)
echo ""
echo "� Cleaning up containerd containers..."
sudo crictl ps -a | grep -E 'home-service|smart-observe|mcp-query' | awk '{print $1}' | xargs -r sudo crictl rm || true

# Clean up containerd images
echo ""
echo "�️  Removing containerd images..."
sudo crictl images | grep -E 'home-service|smart-observe|mcp-query' | awk '{print $3}' | xargs -r sudo crictl rmi || true

# Restart all deployments
echo ""
echo "♻️  Restarting all deployments..."
kubectl rollout restart deployment/home-service -n platform-services
kubectl rollout restart deployment/smart-observe-service -n platform-services
kubectl rollout restart deployment/mcp-query-service -n platform-services
kubectl rollout restart deployment/grafana -n platform-services

# Wait for deployments to be ready
echo ""
echo "⏳ Waiting for all pods to be ready (timeout: 180s)..."
kubectl wait --for=condition=ready pod -l app=home-service -n platform-services --timeout=180s || echo "⚠️  home-service timeout"
kubectl wait --for=condition=ready pod -l app=smart-observe-service -n platform-services --timeout=180s || echo "⚠️  smart-observe timeout"
kubectl wait --for=condition=ready pod -l app=mcp-query-service -n platform-services --timeout=180s || echo "⚠️  mcp-query timeout"
kubectl wait --for=condition=ready pod -l app=grafana -n platform-services --timeout=180s || echo "⚠️  grafana timeout"

# Show final pod status
echo ""
echo "📊 Final pod status:"
kubectl get pods -n platform-services -o wide

# Show pod events for any issues
echo ""
echo "📋 Recent pod events:"
kubectl get events -n platform-services --sort-by='.lastTimestamp' | tail -20

# Test services
echo ""
echo "🧪 Testing services..."
echo ""
echo "Home Service (30080):"
curl -s -o /dev/null -w "HTTP Status: %{http_code}\n" http://localhost:30080/health || echo "❌ Failed"

echo ""
echo "Smart Observe (30081):"
curl -s -o /dev/null -w "HTTP Status: %{http_code}\n" http://localhost:30081/health || echo "❌ Failed"

echo ""
echo "MCP Query (30082):"
curl -s -o /dev/null -w "HTTP Status: %{http_code}\n" http://localhost:30082/health || echo "❌ Failed"

echo ""
echo "Grafana (30083):"
curl -s -o /dev/null -w "HTTP Status: %{http_code}\n" http://localhost:30083 || echo "❌ Failed"

# Show service endpoints
echo ""
echo "🌐 Service URLs:"
echo "   Home Service:     http://10.7.254.20:30080"
echo "   Smart Observe:    http://10.7.254.20:30081"
echo "   MCP Query:        http://10.7.254.20:30082"
echo "   Grafana:          http://10.7.254.20:30083"
echo "   System Diagram:   http://10.7.254.20:30080/system-diagram"

echo ""
echo "================================================"
echo "✅ Cleanup and restart complete!"
echo ""
echo "If services are still not loading, check logs:"
echo "  kubectl logs -l app=home-service -n platform-services --tail=50"
echo "  kubectl logs -l app=smart-observe-service -n platform-services --tail=50"
echo "  kubectl logs -l app=mcp-query-service -n platform-services --tail=50"
