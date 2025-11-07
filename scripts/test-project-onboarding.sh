#!/bin/bash
# Project Onboarding Test Script
# This script demonstrates how to onboard a new project and get an API token

set -e

API_URL="http://localhost:8080/api/v1"
ADMIN_TOKEN="test-token-12345"  # Replace with your actual admin token

echo "🚀 Project Onboarding Demo"
echo "=========================="
echo ""

# Step 1: Login (if auth is required)
echo "📝 Step 1: Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST "${API_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }')

echo "Login response: ${LOGIN_RESPONSE}"
TOKEN=$(echo ${LOGIN_RESPONSE} | jq -r '.token // empty')

if [ -z "$TOKEN" ]; then
  echo "⚠️  Login failed or not required, using test token"
  TOKEN="$ADMIN_TOKEN"
fi

echo "Using token: ${TOKEN:0:20}..."
echo ""

# Step 2: Create a new project
echo "📦 Step 2: Creating new project..."
PROJECT_DATA='{
  "name": "my-test-project",
  "description": "Test project for metrics onboarding",
  "team_id": "team-platform",
  "environment": "development",
  "created_by": "admin@company.com"
}'

CREATE_RESPONSE=$(curl -s -X POST "${API_URL}/projects" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "${PROJECT_DATA}")

echo "Project created!"
echo "${CREATE_RESPONSE}" | jq '.'

# Extract the API token
API_TOKEN=$(echo ${CREATE_RESPONSE} | jq -r '.token // empty')

if [ -z "$API_TOKEN" ]; then
  echo "❌ Failed to create project or get token"
  exit 1
fi

PROJECT_ID=$(echo ${CREATE_RESPONSE} | jq -r '.project.id')
PROJECT_NAME=$(echo ${CREATE_RESPONSE} | jq -r '.project.name')

echo ""
echo "✅ Project created successfully!"
echo "   Project ID: ${PROJECT_ID}"
echo "   Project Name: ${PROJECT_NAME}"
echo "   API Token: ${API_TOKEN}"
echo ""

# Step 3: Save the token to a file
echo "💾 Step 3: Saving token to file..."
echo "${API_TOKEN}" > .project-token
echo "   Token saved to: .project-token"
echo ""

# Step 4: Test the token with OTel Gateway
echo "🔐 Step 4: Testing authentication with OTel Gateway..."
echo "   Endpoint: http://localhost:30318/v1/metrics"
echo "   Credentials: ${PROJECT_NAME}:${API_TOKEN}"

# Create base64 encoded credentials for Basic Auth
CREDENTIALS="${PROJECT_NAME}:${API_TOKEN}"
AUTH_HEADER=$(echo -n "${CREDENTIALS}" | base64)

TEST_RESPONSE=$(curl -s -w "\nHTTP_STATUS:%{http_code}" -X POST http://localhost:30318/v1/metrics \
  -H "Authorization: Basic ${AUTH_HEADER}" \
  -H "Content-Type: application/json" \
  -d '{"resourceMetrics":[]}')

HTTP_STATUS=$(echo "${TEST_RESPONSE}" | grep "HTTP_STATUS" | cut -d: -f2)

if [ "$HTTP_STATUS" = "200" ]; then
  echo "   ✅ Authentication successful! (HTTP 200)"
else
  echo "   ❌ Authentication failed! (HTTP ${HTTP_STATUS})"
  echo "   Response: ${TEST_RESPONSE}"
fi

echo ""

# Step 5: List all projects
echo "📋 Step 5: Listing all projects..."
curl -s -X GET "${API_URL}/projects" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.projects[] | {id, name, status, environment}'

echo ""

# Step 6: Show how to use the token in Python
echo "🐍 Step 6: Python usage example:"
echo ""
cat << 'EOF'
# Python code to send metrics with the new token:

from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
import base64

# Your credentials
project_name = "my-test-project"
api_token = "YOUR_TOKEN_HERE"  # From .project-token file

# Create auth header
credentials = f"{project_name}:{api_token}"
auth_header = base64.b64encode(credentials.encode()).decode()

# Create exporter with authentication
exporter = OTLPMetricExporter(
    endpoint='http://localhost:30318/v1/metrics',
    headers={
        'Authorization': f'Basic {auth_header}'
    }
)

# Use with OpenTelemetry SDK...
EOF

echo ""
echo "✨ Onboarding complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Save your API token from .project-token file"
echo "   2. Use it in your application with Basic Auth"
echo "   3. Format: username=${PROJECT_NAME}, password=${API_TOKEN}"
echo ""
echo "🔑 Quick test command:"
echo "   curl -u '${PROJECT_NAME}:${API_TOKEN}' \\"
echo "        -X POST http://localhost:30318/v1/metrics \\"
echo "        -H 'Content-Type: application/json' \\"
echo "        -d '{\"resourceMetrics\":[]}'"
echo ""
