# vLLM Self-Hosted LLM Setup Guide

This guide shows how to deploy a **FREE, self-hosted LLM** for the MCP Query Service using vLLM.

## Why Self-Host?

✅ **Free** - No API costs  
✅ **Privacy** - Your queries stay on your infrastructure  
✅ **Control** - Choose any open-source model  
✅ **Fast** - Low latency within your cluster  

## Quick Start Options

> **Default configuration:** The MCP Query Service targets the cluster-scoped `vllm-qwen-service` (CPU-friendly) running **Qwen/Qwen2.5-Coder-7B-Instruct**. The vLLM server runs **without authentication** (no `--api-key` flag), allowing direct in-cluster access. If you already have the CPU manifest applied (`k8s/vllm-gpu-service.yaml`), no further action is needed. You can optionally deploy alternative models and update `LLM_BASE_URL`/`LLM_MODEL` in `k8s/mcp-query-service.yaml` when GPU capacity is available.

### Option 1: CPU-Only (No GPU Required) - EASIEST

**Best for testing, works on any server**

```bash
# Deploy small model on CPU
kubectl apply -f k8s/vllm-cpu-service.yaml

# Update MCP config
kubectl set env deployment/mcp-query-service \
  -n platform-services \
  LLM_ENABLED=true \
  LLM_BASE_URL=http://vllm-cpu-service.llm-services.svc.cluster.local:8000/v1 \
  LLM_MODEL=Qwen/Qwen2.5-Coder-1.5B-Instruct \
  OPENAI_API_KEY=EMPTY
```

**Models for CPU:**
- `Qwen/Qwen2.5-Coder-1.5B-Instruct` (1.5B params) - Fast, good quality
- `deepseek-ai/deepseek-coder-1.3b-instruct` (1.3B params) - Code-focused
- `TinyLlama/TinyLlama-1.1B-Chat-v1.0` (1.1B params) - Fastest

### Option 2: GPU-Accelerated - FASTEST

**Best for production, requires NVIDIA GPU**

```bash
# Deploy GPU-optimized model
kubectl apply -f k8s/vllm-service.yaml

# Update MCP config
kubectl set env deployment/mcp-query-service \
  -n platform-services \
  LLM_ENABLED=true \
  LLM_BASE_URL=http://vllm-service.llm-services.svc.cluster.local:8000/v1 \
  LLM_MODEL=deepseek-ai/deepseek-coder-6.7b-instruct \
  OPENAI_API_KEY=EMPTY
```

**Models for GPU (6.7B-8B):**
- `deepseek-ai/deepseek-coder-6.7b-instruct` - Excellent for PromQL
- `meta-llama/Meta-Llama-3.1-8B-Instruct` - General purpose
- `Qwen/Qwen2.5-Coder-7B-Instruct` - Code expert

### Option 3: Ollama Alternative

If you prefer Ollama:

```bash
# Deploy Ollama
kubectl create deployment ollama --image=ollama/ollama:latest -n llm-services
kubectl expose deployment ollama --port=11434 --type=ClusterIP -n llm-services

# Pull model
kubectl exec -it deployment/ollama -n llm-services -- ollama pull deepseek-coder:6.7b

# Update MCP config
kubectl set env deployment/mcp-query-service \
  -n platform-services \
  LLM_ENABLED=true \
  LLM_BASE_URL=http://ollama.llm-services.svc.cluster.local:11434/v1 \
  LLM_MODEL=deepseek-coder:6.7b \
  OPENAI_API_KEY=EMPTY
```

## Recommended Models by Use Case

| Use Case | CPU Model | GPU Model | Size | Quality |
|----------|-----------|-----------|------|---------|
| **Testing** | Qwen 1.5B | DeepSeek 6.7B | Small | Good |
| **PromQL Generation** | Qwen-Coder 1.5B | DeepSeek-Coder 6.7B | Small-Med | Excellent |
| **Production** | Qwen 3B | Llama 3.1 8B | Medium | Best |

## Verification

After deployment, test the LLM:

```bash
# Test vLLM endpoint
curl http://10.7.254.20:30083/v1/models

# Test MCP natural language query
curl -X POST http://10.7.254.20:30082/api/query/nl \
  -H "Content-Type: application/json" \
  -d '{"question": "Show CPU usage for all nodes", "execute": true}'
```

## Performance Comparison

| Setup | Latency | Cost | Quality |
|-------|---------|------|---------|
| **OpenAI GPT-4** | ~2-5s | $0.03/1K tokens | Excellent |
| **vLLM GPU (DeepSeek 6.7B)** | ~0.5-1s | FREE | Very Good |
| **vLLM CPU (Qwen 1.5B)** | ~5-10s | FREE | Good |
| **Ollama (DeepSeek 6.7B)** | ~1-2s | FREE | Very Good |

## Troubleshooting

### Pod Not Starting

```bash
# Check logs
kubectl logs -n llm-services deployment/vllm-cpu

# Common issues:
# 1. Out of memory - reduce max-model-len
# 2. Model download timeout - pre-download to persistent volume
# 3. No GPU found - use CPU version
```

### Slow Inference

```bash
# For CPU: Use smaller model or increase CPU resources
kubectl set resources deployment/vllm-cpu -n llm-services \
  --requests=cpu=4,memory=8Gi \
  --limits=cpu=8,memory=16Gi

# For GPU: Check GPU utilization
kubectl exec -it deployment/vllm-service -n llm-services -- nvidia-smi
```

### API Not Responding

```bash
# Check service connectivity
kubectl run -it --rm debug --image=curlimages/curl:latest --restart=Never \
  -- curl http://vllm-cpu-service.llm-services.svc.cluster.local:8000/health
```

## Current MCP Query Service Status

The MCP service will now:
- ✅ Start successfully even without LLM configured
- ✅ Support vLLM/Ollama/OpenAI interchangeably
- ✅ Show clear errors if LLM unavailable
- ✅ Allow you to switch models easily

## Next Steps

1. **Deploy vLLM**: `kubectl apply -f k8s/vllm-cpu-service.yaml`
2. **Update MCP config**: Use the `kubectl set env` command above
3. **Rebuild MCP pod**: `kubectl rollout restart deployment/mcp-query-service -n platform-services`
4. **Test**: Navigate to http://10.7.254.20:30082 and try natural language queries

## Cost Savings

Instead of paying OpenAI:
- **1M tokens/month** = ~$30-60/month with GPT-4
- **vLLM self-hosted** = $0 (just server costs you already have)

**Savings: $360-720/year** 💰
