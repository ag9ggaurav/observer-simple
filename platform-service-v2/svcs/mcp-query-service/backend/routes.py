"""API routes for MCP Query Service"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import pandas as pd
import logging

from .config import settings
from .models.database import get_db
from .models.alert_manager import AlertManager
from .models.anomaly_detector import AnomalyDetector
from .clients.prometheus_client import PrometheusClient
from .clients.llm_client import LLMClient
from .mcp.protocol import MCPRequest, MCPResponse
from .mcp.server import ObservabilityMCPServer

logger = logging.getLogger(__name__)

router = APIRouter()

# Initialize clients
prom_client = PrometheusClient(settings.prometheus_url)
llm_client = None
if settings.llm_enabled:
    try:
        llm_client = LLMClient(
            api_key=settings.openai_api_key or "EMPTY",
            model=settings.llm_model,
            base_url=settings.llm_base_url
        )
        logger.info(f"✅ LLM client initialized: {settings.llm_model}")
    except Exception as e:
        logger.warning(f"⚠️ LLM client initialization failed: {e}. Natural language queries will be disabled.")
anomaly_detector = AnomalyDetector()

# MCP Server will be initialized with alert_manager
mcp_server: Optional[ObservabilityMCPServer] = None


# Request/Response Models
class QueryRequest(BaseModel):
    query: str
    time: Optional[str] = None


class NLQueryRequest(BaseModel):
    question: str
    execute: bool = True  # Auto-execute the translated query


class AnomalyDetectionRequest(BaseModel):
    metric_name: str
    time_range: str = "1h"  # 1h, 24h, 7d
    algorithm: str = "isolation_forest"  # isolation_forest, statistical, prophet
    sensitivity: float = 0.1


class AlertCreateRequest(BaseModel):
    name: str
    metric: str
    condition: Dict[str, Any]  # {"type": "threshold", "operator": ">", "value": 80}
    severity: str = "warning"  # critical, warning, info
    notification_channels: List[str] = []


class AlertUpdateRequest(BaseModel):
    status: Optional[str] = None
    severity: Optional[str] = None
    condition: Optional[Dict[str, Any]] = None
    notification_channels: Optional[List[str]] = None


# ==================== Prometheus Query Routes ====================

@router.post("/query")
async def query_prometheus(request: QueryRequest):
    """Execute PromQL query"""
    try:
        result = await prom_client.query(request.query, request.time)
        return result
    except Exception as e:
        logger.error(f"Query error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/query/nl")
async def natural_language_query(request: NLQueryRequest):
    """Translate natural language to PromQL and optionally execute"""
    if not llm_client:
        raise HTTPException(
            status_code=503,
            detail="LLM service not configured. Set OPENAI_API_KEY environment variable."
        )
    
    try:
        # Get available metrics for context
        metrics = await prom_client.get_label_values("__name__")
        
        # Translate to PromQL
        translation = await llm_client.translate_to_promql(
            question=request.question,
            available_metrics=metrics
        )
        
        if translation.get("status") != "success":
            return translation
        
        # Execute if requested
        if request.execute and "promql" in translation:
            result = await prom_client.query(translation["promql"])
            translation["execution_result"] = result
        
        return translation
    except Exception as e:
        logger.error(f"NL query error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/metrics")
async def list_metrics(pattern: Optional[str] = None):
    """List available metrics"""
    try:
        metrics = await prom_client.get_label_values("__name__")
        
        if pattern:
            metrics = [m for m in metrics if pattern.lower() in m.lower()]
        
        return {
            "status": "success",
            "total": len(metrics),
            "metrics": metrics[:500]  # Limit for performance
        }
    except Exception as e:
        logger.error(f"List metrics error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/metrics/{metric_name}/metadata")
async def get_metric_metadata(metric_name: str):
    """Get metadata for a specific metric"""
    try:
        metadata = await prom_client.get_metric_metadata(metric_name)
        return metadata
    except Exception as e:
        logger.error(f"Get metadata error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== Anomaly Detection Routes ====================

@router.post("/anomaly/detect")
async def detect_anomalies(request: AnomalyDetectionRequest, db: Session = Depends(get_db)):
    """Detect anomalies in time-series data"""
    try:
        # Parse time range
        time_unit = request.time_range[-1]
        time_value = int(request.time_range[:-1])
        
        end_time = datetime.now()
        if time_unit == 'h':
            start_time = end_time - timedelta(hours=time_value)
        elif time_unit == 'd':
            start_time = end_time - timedelta(days=time_value)
        elif time_unit == 'm':
            start_time = end_time - timedelta(minutes=time_value)
        else:
            start_time = end_time - timedelta(hours=1)
        
        # Fetch data from Prometheus
        result = await prom_client.query_range(
            query=request.metric_name,
            start_time=start_time,
            end_time=end_time,
            step="1m"
        )
        
        if result.get("status") != "success" or not result.get("data"):
            raise HTTPException(status_code=404, detail="No data found for metric")
        
        # Convert to DataFrame
        records = []
        for series in result["data"]:
            for timestamp, value in series.get('values', []):
                try:
                    records.append({
                        'timestamp': datetime.fromtimestamp(timestamp),
                        'value': float(value)
                    })
                except (ValueError, TypeError):
                    continue
        
        if not records:
            raise HTTPException(status_code=404, detail="No valid data points found")
        
        df = pd.DataFrame(records)
        df = df.sort_values('timestamp').reset_index(drop=True)
        
        # Run anomaly detection
        if request.algorithm == "isolation_forest":
            anomalies, scores, model_info = await anomaly_detector.detect_isolation_forest(
                df, contamination=request.sensitivity
            )
        elif request.algorithm == "statistical":
            anomalies, scores, model_info = await anomaly_detector.detect_statistical(
                df, std_threshold=3.0 / request.sensitivity
            )
        elif request.algorithm == "prophet":
            anomalies, forecast, model_info = await anomaly_detector.detect_prophet(
                df, threshold=1 - request.sensitivity
            )
            scores = np.zeros(len(df))  # Prophet doesn't provide scores
        else:
            raise HTTPException(status_code=400, detail=f"Unknown algorithm: {request.algorithm}")
        
        # Format results
        anomaly_points = []
        for idx in anomalies[:50]:  # Limit to 50 anomalies
            anomaly_points.append({
                "timestamp": df.iloc[idx]['timestamp'].isoformat(),
                "value": float(df.iloc[idx]['value']),
                "index": int(idx),
                "score": float(scores[idx]) if len(scores) > idx else 0.0
            })
        
        response = {
            "status": "success",
            "metric": request.metric_name,
            "algorithm": request.algorithm,
            "time_range": request.time_range,
            "total_points": len(df),
            "anomalies_found": len(anomalies),
            "anomaly_percentage": round(len(anomalies) / len(df) * 100, 2),
            "anomaly_points": anomaly_points,
            "model_info": model_info,
            "summary": {
                "mean": float(df['value'].mean()),
                "std": float(df['value'].std()),
                "min": float(df['value'].min()),
                "max": float(df['value'].max()),
                "severity": "high" if len(anomalies) / len(df) > 0.1 else "low"
            }
        }
        
        # Save to database
        from .models.database import AnomalyResult
        anomaly_result = AnomalyResult(
            metric_name=request.metric_name,
            algorithm=request.algorithm,
            time_range=request.time_range,
            anomalies_found=len(anomalies),
            anomaly_percentage=response["anomaly_percentage"],
            results=response
        )
        db.add(anomaly_result)
        db.commit()
        
        return response
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Anomaly detection error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/anomaly/history")
async def get_anomaly_history(
    metric_name: Optional[str] = None,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """Get anomaly detection history"""
    try:
        from .models.database import AnomalyResult
        
        query = db.query(AnomalyResult)
        if metric_name:
            query = query.filter(AnomalyResult.metric_name == metric_name)
        
        results = query.order_by(AnomalyResult.timestamp.desc()).limit(limit).all()
        
        return {
            "status": "success",
            "total": len(results),
            "results": [
                {
                    "id": r.id,
                    "metric_name": r.metric_name,
                    "algorithm": r.algorithm,
                    "time_range": r.time_range,
                    "anomalies_found": r.anomalies_found,
                    "anomaly_percentage": r.anomaly_percentage,
                    "timestamp": r.timestamp.isoformat() if r.timestamp else None
                }
                for r in results
            ]
        }
    except Exception as e:
        logger.error(f"Get anomaly history error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== Alert Management Routes ====================

@router.post("/alerts")
async def create_alert(request: AlertCreateRequest, db: Session = Depends(get_db)):
    """Create a new alert rule"""
    try:
        alert_manager = AlertManager(db, prom_client)
        result = alert_manager.create_alert(
            name=request.name,
            metric=request.metric,
            condition=request.condition,
            severity=request.severity,
            notification_channels=request.notification_channels
        )
        return {"status": "success", "alert": result}
    except Exception as e:
        logger.error(f"Create alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/alerts")
async def list_alerts(
    status: str = "all",
    severity: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """List all alerts"""
    try:
        alert_manager = AlertManager(db, prom_client)
        alerts = alert_manager.list_alerts(status=status, severity=severity)
        return {"status": "success", "total": len(alerts), "alerts": alerts}
    except Exception as e:
        logger.error(f"List alerts error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/alerts/{alert_id}")
async def get_alert(alert_id: int, db: Session = Depends(get_db)):
    """Get a specific alert"""
    try:
        alert_manager = AlertManager(db, prom_client)
        alert = alert_manager.get_alert(alert_id)
        if not alert:
            raise HTTPException(status_code=404, detail="Alert not found")
        return {"status": "success", "alert": alert}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/alerts/{alert_id}")
async def update_alert(
    alert_id: int,
    request: AlertUpdateRequest,
    db: Session = Depends(get_db)
):
    """Update an alert"""
    try:
        alert_manager = AlertManager(db, prom_client)
        updates = {k: v for k, v in request.dict().items() if v is not None}
        result = alert_manager.update_alert(alert_id, updates)
        if not result:
            raise HTTPException(status_code=404, detail="Alert not found")
        return {"status": "success", "alert": result}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Update alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/alerts/{alert_id}")
async def delete_alert(alert_id: int, db: Session = Depends(get_db)):
    """Delete an alert"""
    try:
        alert_manager = AlertManager(db, prom_client)
        success = alert_manager.delete_alert(alert_id)
        if not success:
            raise HTTPException(status_code=404, detail="Alert not found")
        return {"status": "success", "message": "Alert deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/alerts/{alert_id}/check")
async def check_alert(alert_id: int, db: Session = Depends(get_db)):
    """Manually check an alert"""
    try:
        alert_manager = AlertManager(db, prom_client)
        result = await alert_manager.check_alert(alert_id)
        return result
    except Exception as e:
        logger.error(f"Check alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/alerts/{alert_id}/history")
async def get_alert_history(alert_id: int, limit: int = 100, db: Session = Depends(get_db)):
    """Get alert history"""
    try:
        alert_manager = AlertManager(db, prom_client)
        history = alert_manager.get_alert_history(alert_id=alert_id, limit=limit)
        return {"status": "success", "total": len(history), "history": history}
    except Exception as e:
        logger.error(f"Get alert history error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/alerts/history/all")
async def get_all_alert_history(limit: int = 100, db: Session = Depends(get_db)):
    """Get all alert history"""
    try:
        alert_manager = AlertManager(db, prom_client)
        history = alert_manager.get_alert_history(limit=limit)
        return {"status": "success", "total": len(history), "history": history}
    except Exception as e:
        logger.error(f"Get all history error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# Model Context Protocol (MCP) Endpoints
# ============================================================================

@router.post("/mcp")
async def mcp_endpoint(request: MCPRequest, db: Session = Depends(get_db)):
    """
    Model Context Protocol (MCP) endpoint
    
    Implements Anthropic's MCP specification for AI assistant integration.
    Supports JSON-RPC 2.0 protocol with methods:
    - initialize: Initialize MCP session
    - resources/list: List available resources (metrics, alerts)
    - resources/read: Read resource content
    - tools/list: List available tools
    - tools/call: Execute tools (query, detect anomalies, create alerts)
    
    Example MCP request:
    ```json
    {
      "jsonrpc": "2.0",
      "id": 1,
      "method": "tools/list",
      "params": {}
    }
    ```
    """
    global mcp_server
    
    try:
        # Initialize MCP server if needed
        if mcp_server is None:
            alert_manager = AlertManager(db, prom_client)
            mcp_server = ObservabilityMCPServer(
                prom_client=prom_client,
                anomaly_detector=anomaly_detector,
                alert_manager=alert_manager
            )
            logger.info("✅ MCP server initialized")
        
        # Handle MCP request
        response = await mcp_server.handle_request(request)
        
        # Ensure response is a dict for JSON serialization
        if isinstance(response, MCPResponse):
            return response.model_dump(exclude_none=True)
        return response
    
    except Exception as e:
        logger.error(f"MCP endpoint error: {e}", exc_info=True)
        return MCPResponse(
            id=request.id,
            error={
                "code": -32603,
                "message": f"Internal error: {str(e)}"
            }
        )


@router.get("/mcp/info")
async def mcp_info():
    """
    Get MCP server information
    
    Returns server capabilities, version, and available resources/tools.
    This endpoint helps clients discover what the MCP server can do.
    """
    return {
        "name": "observability-mcp-server",
        "version": "1.0.0",
        "protocol": "Model Context Protocol (MCP)",
        "specification": "https://spec.modelcontextprotocol.io/",
        "capabilities": {
            "resources": {
                "description": "Prometheus metrics, alerts, anomaly detection results",
                "listChanged": True
            },
            "tools": {
                "description": "Query metrics, detect anomalies, manage alerts",
                "listChanged": True
            }
        },
        "endpoints": {
            "mcp": "/api/v1/mcp",
            "info": "/api/v1/mcp/info"
        },
        "tools": [
            "query_metrics",
            "detect_anomalies",
            "create_alert",
            "list_alerts",
            "check_alert"
        ],
        "resources": [
            "resource://metrics/catalog",
            "resource://metrics/{name}",
            "resource://alerts/active"
        ]
    }
