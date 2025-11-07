#!/bin/bash
# Complete setup for OTel Gateway with TLS and Authentication

set -e

NAMESPACE="custom-metrics"

echo "🚀 Setting up OTel Gateway with TLS and Authentication"
echo "======================================================"
echo ""

# Step 1: Generate TLS certificates
echo "Step 1/4: Generating TLS certificates..."
if [ ! -f "./tls-certs/tls.crt" ]; then
    chmod +x scripts/generate-tls-certs.sh
    ./scripts/generate-tls-certs.sh
else
    echo "   ✅ TLS certificates already exist"
fi
echo ""

# Step 2: Generate API keys
echo "Step 2/4: Generating API keys..."
if [ ! -f "./api-keys/keys.txt" ]; then
    chmod +x scripts/generate-api-keys.sh
    ./scripts/generate-api-keys.sh
else
    echo "   ✅ API keys already exist"
fi
echo ""

# Step 3: Deploy Helm chart
echo "Step 3/4: Deploying Helm chart..."
read -p "Enable authentication? (y/n): " enable_auth

if [ "$enable_auth" = "y" ] || [ "$enable_auth" = "Y" ]; then
    echo "   🔐 Deploying with authentication enabled..."
    helm upgrade custom-metrics-infra ./helm \
        --namespace ${NAMESPACE} \
        --set authentication.enabled=true \
        --install
else
    echo "   📦 Deploying without authentication..."
    helm upgrade custom-metrics-infra ./helm \
        --namespace ${NAMESPACE} \
        --install
fi
echo ""

# Step 4: Verify deployment
echo "Step 4/4: Verifying deployment..."
echo ""

echo "   Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod \
    -l app=otel-collector-gateway \
    -n ${NAMESPACE} \
    --timeout=60s

echo ""
echo "✅ Deployment Complete!"
echo ""

# Display service information
echo "📋 Service Information:"
echo ""
kubectl get svc otel-collector-gateway -n ${NAMESPACE}
echo ""

# Get Node IP
NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
echo "🌐 Node IP: ${NODE_IP}"
echo ""

echo "📍 Access Endpoints:"
echo ""
echo "   Local (localhost):"
echo "   - gRPC: https://localhost:30317"
echo "   - HTTP: https://localhost:30318/v1/metrics"
echo ""
echo "   External (node IP):"
echo "   - gRPC: https://${NODE_IP}:30317"
echo "   - HTTP: https://${NODE_IP}:30318/v1/metrics"
echo ""

if [ "$enable_auth" = "y" ] || [ "$enable_auth" = "Y" ]; then
    echo "🔐 Authentication is ENABLED"
    echo ""
    echo "   To test with authentication:"
    echo "   1. Load API key: source ./api-keys/.env"
    echo "   2. Run test: python3 test-metric-authenticated.py"
    echo ""
    echo "   Or with curl:"
    if [ -f "./api-keys/.env" ]; then
        source ./api-keys/.env
        echo "   curl -k https://localhost:30318/v1/metrics \\"
        echo "     -H 'Authorization: Bearer ${OTEL_API_KEY}'"
    fi
else
    echo "🔓 Authentication is DISABLED"
    echo ""
    echo "   To test without authentication:"
    echo "   python3 test-metric-http.py"
    echo ""
    echo "   Or with curl:"
    echo "   curl -k https://localhost:30318/v1/metrics"
fi
echo ""

echo "📚 Documentation:"
echo "   - Authentication: docs/AUTHENTICATION.md"
echo "   - TLS Setup: docs/TLS-SETUP.md"
echo "   - Quick Start: NODEPORT-QUICKSTART.md"
echo ""

echo "🎉 Setup complete! Ready to receive metrics."
echo ""
