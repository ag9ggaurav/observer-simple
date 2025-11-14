"""LLM client for natural language to PromQL translation"""
import openai
from typing import Dict, List, Optional, Any
import json
import logging
import os

logger = logging.getLogger(__name__)


class LLMClient:
    def __init__(
        self, 
        api_key: str = "EMPTY", 
        model: str = "gpt-4",
        base_url: Optional[str] = None
    ):
        """Initialize LLM client
        
        Args:
            api_key: API key (use "EMPTY" for vLLM/local models without auth)
            model: Model name (e.g., "gpt-4", "deepseek-coder", "llama-3.1-8b")
            base_url: Custom API endpoint (e.g., "http://vllm-service:8000/v1" for vLLM)
        """
        # For vLLM without --api-key flag, don't send any API key
        # This prevents "Incorrect API key provided" errors
        if base_url and (api_key == "EMPTY" or not api_key):
            self.client = openai.OpenAI(api_key="dummy-key-not-validated", base_url=base_url)
            logger.info(f"✅ LLM client initialized with custom endpoint (no auth): {base_url}")
        elif base_url:
            self.client = openai.OpenAI(api_key=api_key, base_url=base_url)
            logger.info(f"✅ LLM client initialized with custom endpoint: {base_url}")
        else:
            self.client = openai.OpenAI(api_key=api_key)
            logger.info(f"✅ LLM client initialized with OpenAI")
        
        self.model = model
        logger.info(f"📦 Using model: {model}")
    
    async def translate_to_promql(
        self,
        question: str,
        available_metrics: List[str],
        context: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """Translate natural language question to PromQL"""
        
        # Limit metrics list for prompt size
        metrics_sample = available_metrics[:100] if len(available_metrics) > 100 else available_metrics
        
        system_prompt = f"""You are a Prometheus query expert. Translate natural language questions into valid PromQL queries.

Available metrics (sample): {', '.join(metrics_sample)}

Guidelines:
1. Use proper PromQL syntax
2. For counters, use rate() or irate()
3. Use appropriate aggregations (avg, sum, max, min, count)
4. Consider time ranges in square brackets [5m], [1h], etc.
5. Use label matchers {{label="value"}} when filtering
6. Return ONLY the PromQL query without explanations

Common patterns:
- CPU usage: rate(container_cpu_usage_seconds_total[5m])
- Memory: container_memory_usage_bytes
- Network: rate(container_network_transmit_bytes_total[5m])
- Top N: topk(5, metric)
- Percentile: histogram_quantile(0.95, metric)

Examples:
Q: "What's the CPU usage for node-1?"
A: avg(rate(node_cpu_seconds_total{{instance="node-1", mode!="idle"}}[5m]))

Q: "Show memory usage over last hour"
A: container_memory_usage_bytes[1h]

Q: "Top 5 pods by network traffic"
A: topk(5, rate(container_network_transmit_bytes_total[5m]))

Q: "95th percentile response time"
A: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
"""
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": question}
                ],
                temperature=0.1,
                max_tokens=500
            )
            
            promql = response.choices[0].message.content.strip()
            
            # Remove markdown code blocks if present
            if promql.startswith("```"):
                promql = promql.split("\n", 1)[1]
            if promql.endswith("```"):
                promql = promql.rsplit("\n", 1)[0]
            promql = promql.strip()
            
            return {
                "status": "success",
                "question": question,
                "promql": promql,
                "confidence": "high" if len(promql) < 200 else "medium",
                "model": self.model
            }
        except Exception as e:
            logger.error(f"LLM translation error: {e}")
            return {
                "status": "error",
                "error": str(e),
                "question": question
            }
    
    async def explain_promql(self, promql: str) -> Dict[str, Any]:
        """Explain what a PromQL query does in natural language"""
        
        system_prompt = """You are a Prometheus expert. Explain PromQL queries in simple, clear language.
Focus on:
1. What metric is being queried
2. What time range is used
3. What aggregations are applied
4. What the result represents

Keep explanations concise (2-3 sentences)."""
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Explain this PromQL query: {promql}"}
                ],
                temperature=0.3,
                max_tokens=200
            )
            
            explanation = response.choices[0].message.content.strip()
            
            return {
                "status": "success",
                "promql": promql,
                "explanation": explanation
            }
        except Exception as e:
            logger.error(f"LLM explanation error: {e}")
            return {
                "status": "error",
                "error": str(e),
                "promql": promql
            }
