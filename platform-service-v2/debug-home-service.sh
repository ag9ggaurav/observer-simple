#!/bin/bash

echo "================================================"
echo "🔍 Debugging Home Service"
echo "================================================"

# Get the pod name
POD_NAME=$(kubectl get pod -n platform-services -l app=home-service -o jsonpath='{.items[0].metadata.name}')

if [ -z "$POD_NAME" ]; then
    echo "❌ No home-service pod found!"
    exit 1
fi

echo ""
echo "📦 Pod: $POD_NAME"
echo ""

echo "🔧 Environment Variables in Pod:"
echo "-----------------------------------"
kubectl exec -n platform-services $POD_NAME -- env | grep -E "(SMART_OBSERVE|GRAFANA|MCP_QUERY|PORT|ENVIRONMENT)" | sort

echo ""
echo "📝 ConfigMap Data:"
echo "-----------------------------------"
kubectl get configmap home-service-config -n platform-services -o jsonpath='{.data}' | python3 -m json.tool 2>/dev/null || kubectl get configmap home-service-config -n platform-services -o yaml | grep -A 10 "data:"

echo ""
echo "🌐 Testing /api/v1/services endpoint FROM INSIDE POD:"
echo "-----------------------------------"
kubectl exec -n platform-services $POD_NAME -- wget -qO- http://localhost:8080/api/v1/services 2>/dev/null

echo ""
echo ""
echo "� Testing from EXTERNAL ACCESS:"
echo "-----------------------------------"
curl -s http://10.7.254.20:30080/api/v1/services

echo ""
echo ""
echo "🏷️ Image Info:"
kubectl get pod -n platform-services $POD_NAME -o jsonpath='{.spec.containers[0].image}'
echo ""
