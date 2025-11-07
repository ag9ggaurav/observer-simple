#!/bin/bash
# Generate and configure API keys for OTel Gateway authentication

set -e

NAMESPACE="custom-metrics"
SECRET_NAME="otel-api-keys"

echo "🔐 Generating API Keys for OTel Gateway Authentication"
echo ""

# Generate API keys for different services
echo "📝 Generating API keys..."
PLATFORM_API_KEY=$(openssl rand -hex 32)
SERVICE_A_KEY=$(openssl rand -hex 32)
SERVICE_B_KEY=$(openssl rand -hex 32)
ADMIN_KEY=$(openssl rand -hex 32)

echo ""
echo "✅ Generated API Keys:"
echo "   Platform API: $PLATFORM_API_KEY"
echo "   Service A:    $SERVICE_A_KEY"
echo "   Service B:    $SERVICE_B_KEY"
echo "   Admin:        $ADMIN_KEY"
echo ""

# Create Kubernetes secret with API keys
echo "🚀 Creating Kubernetes secret with API keys..."
kubectl create secret generic ${SECRET_NAME} \
  --from-literal=platform-api="$PLATFORM_API_KEY" \
  --from-literal=service-a="$SERVICE_A_KEY" \
  --from-literal=service-b="$SERVICE_B_KEY" \
  --from-literal=admin="$ADMIN_KEY" \
  --namespace=${NAMESPACE} \
  --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "✅ Secret '${SECRET_NAME}' created/updated in namespace '${NAMESPACE}'"
echo ""

# Save API keys to a file for reference
mkdir -p ./api-keys
cat > ./api-keys/keys.txt <<EOF
# OTel Gateway API Keys
# Generated: $(date)
# DO NOT COMMIT THIS FILE TO VERSION CONTROL

PLATFORM_API_KEY=${PLATFORM_API_KEY}
SERVICE_A_KEY=${SERVICE_A_KEY}
SERVICE_B_KEY=${SERVICE_B_KEY}
ADMIN_KEY=${ADMIN_KEY}
EOF

cat > ./api-keys/.env <<EOF
OTEL_API_KEY=${PLATFORM_API_KEY}
EOF

echo "📄 API keys saved to ./api-keys/keys.txt"
echo "📄 Default key for testing: ./api-keys/.env"
echo ""

# Add to .gitignore
if [ ! -f .gitignore ]; then
    echo "api-keys/" > .gitignore
elif ! grep -q "api-keys/" .gitignore; then
    echo "api-keys/" >> .gitignore
fi

echo "✅ Added api-keys/ to .gitignore"
echo ""

echo "📋 Next Steps:"
echo ""
echo "1. Update Helm values to enable authentication:"
echo "   Edit helm/values.yaml:"
echo "   authentication:"
echo "     enabled: true"
echo ""
echo "2. Upgrade Helm deployment:"
echo "   helm upgrade custom-metrics-infra ./helm -n ${NAMESPACE}"
echo ""
echo "3. Test with API key:"
echo "   curl -k https://localhost:30318/v1/metrics \\"
echo "     -H 'Authorization: Bearer ${PLATFORM_API_KEY}'"
echo ""
echo "4. Update your Python test script:"
echo "   export OTEL_API_KEY=${PLATFORM_API_KEY}"
echo "   python3 test-metric-http.py"
echo ""

echo "⚠️  IMPORTANT: Save the API keys securely!"
echo "   Keys are stored in: ./api-keys/keys.txt"
echo "   This file is git-ignored for security"
echo ""
