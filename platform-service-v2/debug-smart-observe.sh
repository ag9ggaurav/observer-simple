#!/bin/bash

echo "================================================"
echo "🔍 Debugging Smart Observe Service"
echo "================================================"

POD_NAME=$(kubectl get pod -n platform-services -l app=smart-observe-service -o jsonpath='{.items[0].metadata.name}')

if [ -z "$POD_NAME" ]; then
    echo "❌ No smart-observe-service pod found!"
    exit 1
fi

echo "📦 Pod: $POD_NAME"
echo ""

echo "🔧 Environment Variables:"
echo "-----------------------------------"
kubectl exec -n platform-services $POD_NAME -- env | grep -E "(PORT|JWT_SECRET|ENVIRONMENT|DB_PATH)" | sort

echo ""
echo "🌐 Testing health endpoint:"
echo "-----------------------------------"
kubectl exec -n platform-services $POD_NAME -- wget -qO- http://localhost:8081/health 2>/dev/null

echo ""
echo ""
echo "📁 Checking frontend build files:"
echo "-----------------------------------"
kubectl exec -n platform-services $POD_NAME -- ls -lh /root/frontend/build/

echo ""
echo "📄 Checking index.html:"
echo "-----------------------------------"
kubectl exec -n platform-services $POD_NAME -- ls -lh /root/frontend/build/index.html

echo ""
echo "🔍 Testing root path:"
echo "-----------------------------------"
kubectl exec -n platform-services $POD_NAME -- wget -qO- http://localhost:8081/ 2>/dev/null | head -20

echo ""
echo "📊 Pod logs (last 20 lines):"
echo "-----------------------------------"
kubectl logs -n platform-services $POD_NAME --tail=20

echo ""
echo "🌐 Testing from external (with curl -v):"
echo "-----------------------------------"
curl -v http://10.7.254.20:30081/ 2>&1 | head -30
