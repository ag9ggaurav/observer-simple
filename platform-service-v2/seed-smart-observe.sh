#!/bin/bash

echo "================================================"
echo "🌱 Manually Seeding Smart Observe Database"
echo "================================================"

POD_NAME=$(kubectl get pod -n platform-services -l app=smart-observe-service -o jsonpath='{.items[0].metadata.name}')

if [ -z "$POD_NAME" ]; then
    echo "❌ No smart-observe-service pod found!"
    exit 1
fi

echo "📦 Pod: $POD_NAME"
echo ""

# Get a token
echo "🔑 Getting auth token..."
TOKEN=$(curl -s -X POST http://10.7.254.20:30080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
    echo "❌ Failed to get token"
    exit 1
fi

echo "✅ Got token"
echo ""

echo "👥 Creating Teams..."
echo "-----------------------------------"

# Create Platform Team
curl -s -X POST http://10.7.254.20:30081/api/v1/teams \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Platform Team",
    "email": "platform@company.com",
    "cost_center": "CC-001",
    "budget": 10000
  }' | jq '.'

echo ""

# Create Product Team
curl -s -X POST http://10.7.254.20:30081/api/v1/teams \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Product Team",
    "email": "product@company.com",
    "cost_center": "CC-002",
    "budget": 15000
  }' | jq '.'

echo ""

# Create DevOps Team
curl -s -X POST http://10.7.254.20:30081/api/v1/teams \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "DevOps Team",
    "email": "devops@company.com",
    "cost_center": "CC-003",
    "budget": 12000
  }' | jq '.'

echo ""
echo "🔧 Creating Services..."
echo "-----------------------------------"

# Create API Gateway
curl -s -X POST http://10.7.254.20:30081/api/v1/services \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "API Gateway",
    "description": "Main API Gateway service",
    "environment": "production"
  }' | jq '.'

echo ""

# Create User Service
curl -s -X POST http://10.7.254.20:30081/api/v1/services \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "User Service",
    "description": "User management and authentication service",
    "environment": "production"
  }' | jq '.'

echo ""

# Create Payment Service
curl -s -X POST http://10.7.254.20:30081/api/v1/services \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Payment Service",
    "description": "Payment processing service",
    "environment": "production"
  }' | jq '.'

echo ""

# Create Order Service
curl -s -X POST http://10.7.254.20:30081/api/v1/services \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Order Service",
    "description": "Order management service",
    "environment": "production"
  }' | jq '.'

echo ""
echo "✅ Database seeded successfully!"
echo ""

echo "📊 Verifying - Listing Teams:"
curl -s http://10.7.254.20:30081/api/v1/teams \
  -H "Authorization: Bearer $TOKEN" | jq '.teams[] | {name, email}'

echo ""
echo "📊 Verifying - Listing Services:"
curl -s http://10.7.254.20:30081/api/v1/services \
  -H "Authorization: Bearer $TOKEN" | jq '.services[] | {name, description}'
