"""Prometheus client for querying metrics"""
from prometheus_api_client import PrometheusConnect
from typing import Dict, List, Any, Optional
import logging
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


class PrometheusClient:
    def __init__(self, url: str):
        self.prom = PrometheusConnect(url=url, disable_ssl=True)
        self.url = url
        logger.info(f"Prometheus client initialized: {url}")
    
    async def query(self, query: str, time: Optional[str] = None, limit: int = 100) -> Dict[str, Any]:
        """Execute instant Prometheus query"""
        try:
            params = {}
            if time:
                params['time'] = time
            
            result = self.prom.custom_query(query=query, params=params)
            
            # Limit results for performance
            if isinstance(result, list) and len(result) > limit:
                result = result[:limit]
            
            return {
                "status": "success",
                "data": result,
                "query": query,
                "timestamp": datetime.now().isoformat(),
                "result_count": len(result) if isinstance(result, list) else 1
            }
        except Exception as e:
            logger.error(f"Query error: {e}")
            return {
                "status": "error",
                "error": str(e),
                "query": query
            }
    
    async def query_range(
        self,
        query: str,
        start_time: datetime,
        end_time: datetime,
        step: str = "15s"
    ) -> Dict[str, Any]:
        """Execute range query"""
        try:
            result = self.prom.custom_query_range(
                query=query,
                start_time=start_time,
                end_time=end_time,
                step=step
            )
            
            return {
                "status": "success",
                "data": result,
                "query": query,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
                "step": step,
                "series_count": len(result) if isinstance(result, list) else 0
            }
        except Exception as e:
            logger.error(f"Range query error: {e}")
            return {
                "status": "error",
                "error": str(e),
                "query": query
            }
    
    async def get_label_values(self, label: str = "__name__") -> List[str]:
        """Get all values for a label (useful for discovering metrics)"""
        try:
            labels = self.prom.get_label_values(label_name=label)
            return sorted(labels) if labels else []
        except Exception as e:
            logger.error(f"Get label values error: {e}")
            return []
    
    async def get_metric_metadata(self, metric: str) -> Dict[str, Any]:
        """Get metadata for a specific metric"""
        try:
            # Query recent data to extract labels
            end_time = datetime.now()
            start_time = end_time - timedelta(minutes=5)
            
            metadata = self.prom.custom_query_range(
                query=metric,
                start_time=start_time,
                end_time=end_time,
                step="1m"
            )
            
            # Extract unique labels
            labels = set()
            sample_count = 0
            if isinstance(metadata, list):
                for series in metadata[:10]:  # Limit to first 10 series
                    if 'metric' in series:
                        labels.update(series['metric'].keys())
                    if 'values' in series:
                        sample_count += len(series['values'])
            
            return {
                "metric": metric,
                "labels": list(labels),
                "sample_series": len(metadata) if isinstance(metadata, list) else 0,
                "sample_count": sample_count
            }
        except Exception as e:
            logger.error(f"Get metadata error: {e}")
            return {"metric": metric, "error": str(e)}
