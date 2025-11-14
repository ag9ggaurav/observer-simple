#!/bin/bash
set -e

echo "🚀 Deploying MCP Query Service with Email Notifications"
echo "=========================================="

# Configuration
GMAIL_ADDRESS="observesimple@gmail.com"
GMAIL_APP_PASSWORD="jqafwqdmxwmheqzi"
NAMESPACE="platform-services"

# Step 1: Create/Update Gmail secret
echo ""
echo "📧 Step 1: Creating Gmail secret..."
kubectl create secret generic mcp-gmail-config -n $NAMESPACE \
  --from-literal=GMAIL_ADDRESS="$GMAIL_ADDRESS" \
  --from-literal=GMAIL_APP_PASSWORD="$GMAIL_APP_PASSWORD" \
  --from-literal=EMAIL_ENABLED='true' \
  --from-literal=EMAIL_PROVIDER='gmail' \
  --dry-run=client -o yaml | kubectl apply -f -

echo "✅ Gmail secret created/updated"

# Step 2: Build Docker image
echo ""
echo "🔨 Step 2: Building MCP Query Service image..."
cd svcs/mcp-query-service

# Try nerdctl with sudo, fallback to docker if needed
if command -v nerdctl &> /dev/null; then
    sudo nerdctl build -t mcp-query-service:latest .
elif command -v docker &> /dev/null; then
    sudo docker build -t mcp-query-service:latest .
else
    echo "❌ Neither nerdctl nor docker found"
    exit 1
fi

echo "✅ Image built successfully"

# Step 3: Apply Kubernetes deployment
echo ""
echo "☸️  Step 3: Applying Kubernetes deployment..."
cd ../..
kubectl apply -f k8s/mcp-query-service.yaml

# Step 4: Restart deployment to pick up changes
echo ""
echo "🔄 Step 4: Restarting deployment..."
kubectl rollout restart deployment/mcp-query-service -n $NAMESPACE

# Step 5: Wait for deployment
echo ""
echo "⏳ Step 5: Waiting for deployment to be ready..."
kubectl wait --for=condition=available --timeout=120s deployment/mcp-query-service -n $NAMESPACE

# Step 6: Get pod status
echo ""
echo "📊 Step 6: Checking pod status..."
kubectl get pods -n $NAMESPACE -l app=mcp-query-service

# Step 7: Show logs
echo ""
echo "📋 Step 7: Checking logs for email service initialization..."
sleep 3
kubectl logs -n $NAMESPACE -l app=mcp-query-service --tail=20 | grep -i email || echo "No email logs yet"

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📧 Email notifications are now enabled!"
echo "   - From: $GMAIL_ADDRESS"
echo "   - Service: http://10.7.254.20:30082"
echo ""
echo "🧪 To test:"
echo "   1. Update your alert with notification_channels: ['observesimple@gmail.com']"
echo "   2. Run: python3 cpu-load-test.py --load 0.7 --duration 120"
echo "   3. Check email at observesimple@gmail.com"
echo ""
