#!/bin/bash
# Fix for "page goes blank" and "Incorrect API key" errors in MCP Query Service
# Root cause: vLLM was enforcing --api-key "EMPTY" which OpenAI client rejects

set -e

echo "🔧 Fixing NL Query Authentication Issue"
echo "========================================"
echo ""

# Step 1: Redeploy vLLM without --api-key flag
echo "1️⃣ Redeploying vLLM (removing --api-key enforcement)..."
kubectl apply -f k8s/vllm-gpu-service.yaml
echo "✅ vLLM deployment updated"
echo ""

# Step 2: Wait for vLLM to be ready
echo "2️⃣ Waiting for vLLM pod to be ready..."
kubectl rollout status deployment/vllm-qwen -n llm-services --timeout=300s
echo "✅ vLLM is running"
echo ""

# Step 3: Rebuild MCP Query Service with updated LLM client
echo "3️⃣ Rebuilding MCP Query Service Docker image..."
cd platform-service-v2
docker build -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .
echo "✅ Docker image rebuilt"
echo ""

# Step 4: Update ConfigMap (optional - already correct but for clarity)
echo "4️⃣ Applying updated ConfigMap..."
kubectl apply -f k8s/mcp-query-service.yaml
echo "✅ ConfigMap applied"
echo ""

# Step 5: Restart MCP Query Service pods
echo "5️⃣ Restarting MCP Query Service..."
kubectl rollout restart deployment/mcp-query-service -n platform-services
kubectl rollout status deployment/mcp-query-service -n platform-services --timeout=120s
echo "✅ MCP Query Service restarted"
echo ""

echo "🎉 Fix Complete!"
echo "================"
echo ""
echo "Test the fix:"
echo "  1. Open: http://10.7.254.20:30082"
echo "  2. Go to 'Query Interface' tab"
echo "  3. Enter: 'Show CPU usage for all nodes'"
echo "  4. Click 'Translate & Execute'"
echo ""
echo "Expected: Page should stay visible and show PromQL + results"
echo ""
echo "Check vLLM endpoint:"
echo "  curl http://10.7.254.20:30083/v1/models"
echo ""
echo "Check MCP logs:"
echo "  kubectl logs -n platform-services -l app=mcp-query-service --tail=50"
