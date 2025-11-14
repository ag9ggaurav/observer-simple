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
echo "✅ vLLM deployment updated (restarting in background)"
echo ""

# Step 2: Check vLLM status (non-blocking)
echo "2️⃣ Checking vLLM pod status..."
kubectl get pods -n llm-services -l app=vllm-qwen
echo "⏳ vLLM restart in progress (will be ready in ~2-5 minutes for model download)"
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
echo "✅ MCP Query Service restart initiated"
echo ""

# Step 6: Wait for MCP to be ready
echo "6️⃣ Waiting for MCP Query Service pods..."
kubectl rollout status deployment/mcp-query-service -n platform-services --timeout=120s
echo "✅ MCP Query Service is running"
echo ""

echo "🎉 Fix Complete!"
echo "================"
echo ""
echo "📊 Current Status:"
kubectl get pods -n platform-services -l app=mcp-query-service
kubectl get pods -n llm-services -l app=vllm-qwen
echo ""
echo "🧪 Test the fix:"
echo "  1. Open: http://10.7.254.20:30082"
echo "  2. Go to 'Query Interface' tab"
echo "  3. Enter: 'Show CPU usage for all nodes'"
echo "  4. Click 'Translate & Execute'"
echo ""
echo "Expected: Page stays visible, shows PromQL translation + results"
echo ""
echo "🔍 Verify vLLM is ready (wait if not):"
echo "  kubectl get pods -n llm-services"
echo "  curl http://10.7.254.20:30083/v1/models"
echo ""
echo "📝 Check logs if issues:"
echo "  kubectl logs -n platform-services -l app=mcp-query-service --tail=50"
echo "  kubectl logs -n llm-services -l app=vllm-qwen --tail=50"
