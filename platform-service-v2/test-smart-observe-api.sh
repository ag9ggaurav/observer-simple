#!/bin/bash

echo "================================================"
echo "🔍 Testing Smart Observe API Endpoints"
echo "================================================"

POD_NAME=$(kubectl get pod -n platform-services -l app=smart-observe-service -o jsonpath='{.items[0].metadata.name}')

if [ -z "$POD_NAME" ]; then
    echo "❌ No smart-observe-service pod found!"
    exit 1
fi

echo "📦 Pod: $POD_NAME"
echo ""

# Get a valid token first
echo "🔑 Getting auth token from home-service..."
TOKEN=$(curl -s -X POST http://10.7.254.20:30080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
    echo "❌ Failed to get token"
    exit 1
fi

echo "✅ Got token: ${TOKEN:0:20}..."
echo ""

echo "📊 Testing /api/v1/teams endpoint:"
echo "-----------------------------------"
curl -s http://10.7.254.20:30081/api/v1/teams \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo ""
echo "📊 Testing /api/v1/services endpoint:"
echo "-----------------------------------"
curl -s http://10.7.254.20:30081/api/v1/services \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo ""
echo "📊 Testing /api/v1/projects endpoint:"
echo "-----------------------------------"
curl -s http://10.7.254.20:30081/api/v1/projects \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo ""
echo "📋 Pod logs (last 30 lines):"
echo "-----------------------------------"
kubectl logs -n platform-services $POD_NAME --tail=30
