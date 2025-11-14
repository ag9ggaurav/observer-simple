#!/bin/bash
# Test all service endpoints
# Usage: ./test-services.sh

echo "🧪 Testing All Services"
echo "======================="

NAMESPACE="platform-services"
BASE_URL="http://10.7.254.20"

# Test Home Service
echo ""
echo "🏠 Home Service (Port 30080):"
curl -s -o /dev/null -w "  Health: HTTP %{http_code}\n" ${BASE_URL}:30080/health
curl -s -o /dev/null -w "  Frontend: HTTP %{http_code}\n" ${BASE_URL}:30080/
curl -s -o /dev/null -w "  System Diagram: HTTP %{http_code}\n" ${BASE_URL}:30080/system-diagram

# Test Smart Observe
echo ""
echo "📊 Smart Observe Service (Port 30081):"
curl -s -o /dev/null -w "  Health: HTTP %{http_code}\n" ${BASE_URL}:30081/health
curl -s -o /dev/null -w "  Frontend: HTTP %{http_code}\n" ${BASE_URL}:30081/

# Test MCP Query
echo ""
echo "🤖 MCP Query Service (Port 30082):"
curl -s -o /dev/null -w "  Health: HTTP %{http_code}\n" ${BASE_URL}:30082/health
curl -s -o /dev/null -w "  MCP Info: HTTP %{http_code}\n" ${BASE_URL}:30082/api/v1/mcp/info

# Test Grafana
echo ""
echo "📈 Grafana (Port 30083):"
curl -s -o /dev/null -w "  HTTP %{http_code}\n" ${BASE_URL}:30083/

# Pod Status
echo ""
echo "☸️  Kubernetes Pod Status:"
kubectl get pods -n ${NAMESPACE}

echo ""
echo "✅ Service testing complete!"
