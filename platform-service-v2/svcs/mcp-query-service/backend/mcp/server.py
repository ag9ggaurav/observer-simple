"""
MCP Server for Observability Platform
Exposes Prometheus metrics, anomaly detection, and alerting as MCP resources and tools
"""
from typing import Dict, Any, List
import logging
from .protocol import (
    MCPProtocolHandler, MCPResource, MCPTool, MCPError, MCPErrorCode
)
from ..clients.prometheus_client import PrometheusClient
from ..models.anomaly_detector import AnomalyDetector
from ..models.alert_manager import AlertManager

logger = logging.getLogger(__name__)


class ObservabilityMCPServer(MCPProtocolHandler):
    """MCP Server for Observability Platform"""
    
    def __init__(
        self,
        prom_client: PrometheusClient,
        anomaly_detector: AnomalyDetector,
        alert_manager: AlertManager
    ):
        super().__init__(
            server_name="observability-mcp-server",
            server_version="1.0.0"
        )
        self.prom_client = prom_client
        self.anomaly_detector = anomaly_detector
        self.alert_manager = alert_manager
    
    async def handle_list_resources(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """
        List available Prometheus metrics as MCP resources
        
        Resources represent:
        - Prometheus metrics catalog
        - Alert configurations
        - Anomaly detection results
        """
        try:
            # Get Prometheus metrics (using __name__ label to get all metric names)
            metrics = await self.prom_client.get_label_values("__name__")
            
            resources = []
            
            # Add metrics catalog as resource
            resources.append(MCPResource(
                uri="resource://metrics/catalog",
                name="Prometheus Metrics Catalog",
                description="Complete list of available Prometheus metrics",
                mimeType="application/json"
            ).model_dump())
            
            # Add individual metrics as resources (sample first 100)
            for metric in metrics[:100]:
                metric_name = metric if isinstance(metric, str) else metric.get("__name__", "unknown")
                resources.append(MCPResource(
                    uri=f"resource://metrics/{metric_name}",
                    name=f"Metric: {metric_name}",
                    description=f"Time series data for {metric_name}",
                    mimeType="application/json"
                ).model_dump())
            
            # Add alerts resource
            resources.append(MCPResource(
                uri="resource://alerts/active",
                name="Active Alerts",
                description="Currently active alerts",
                mimeType="application/json"
            ).model_dump())
            
            logger.info(f"Listed {len(resources)} MCP resources")
            return {"resources": resources}
        
        except Exception as e:
            logger.error(f"Error listing resources: {e}")
            raise MCPError(MCPErrorCode.INTERNAL_ERROR, str(e))
    
    async def handle_read_resource(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """
        Read resource content
        
        Supports:
        - resource://metrics/catalog - All metrics
        - resource://metrics/{name} - Specific metric data
        - resource://alerts/active - Active alerts
        """
        uri = params.get("uri")
        
        try:
            if uri == "resource://metrics/catalog":
                # Return full metrics catalog
                metrics = await self.prom_client.get_label_values("__name__")
                
                return {
                    "contents": [{
                        "uri": uri,
                        "mimeType": "application/json",
                        "text": str({"metrics": metrics, "count": len(metrics)})
                    }]
                }
            
            elif uri.startswith("resource://metrics/"):
                # Return specific metric data
                metric_name = uri.replace("resource://metrics/", "")
                result = await self.prom_client.query(metric_name)
                
                return {
                    "contents": [{
                        "uri": uri,
                        "mimeType": "application/json",
                        "text": str(result)
                    }]
                }
            
            elif uri == "resource://alerts/active":
                # Return active alerts
                alerts = self.alert_manager.list_alerts(status='triggered')
                
                return {
                    "contents": [{
                        "uri": uri,
                        "mimeType": "application/json",
                        "text": str({"alerts": alerts, "count": len(alerts)})
                    }]
                }
            
            else:
                raise MCPError(MCPErrorCode.INVALID_PARAMS, f"Unknown resource URI: {uri}")
        
        except Exception as e:
            logger.error(f"Error reading resource {uri}: {e}")
            raise MCPError(MCPErrorCode.INTERNAL_ERROR, str(e))
    
    async def handle_list_tools(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """
        List available MCP tools
        
        Tools:
        - query_metrics: Query Prometheus with PromQL
        - detect_anomalies: Run anomaly detection on metrics
        - create_alert: Create new alert rule
        - list_alerts: List configured alerts
        - check_alert: Check if alert should trigger
        """
        tools = [
            MCPTool(
                name="query_metrics",
                description="Query Prometheus metrics using PromQL. Returns time series data.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "query": {
                            "type": "string",
                            "description": "PromQL query expression (e.g., 'node_cpu_seconds_total')"
                        },
                        "time": {
                            "type": "string",
                            "description": "Optional: Unix timestamp for instant query"
                        },
                        "start": {
                            "type": "string",
                            "description": "Optional: Start time for range query (RFC3339 or Unix)"
                        },
                        "end": {
                            "type": "string",
                            "description": "Optional: End time for range query"
                        },
                        "step": {
                            "type": "string",
                            "description": "Optional: Query resolution step width"
                        }
                    },
                    "required": ["query"]
                }
            ),
            MCPTool(
                name="detect_anomalies",
                description="Detect anomalies in metric time series using ML algorithms (Isolation Forest, Prophet, Z-Score)",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "metric": {
                            "type": "string",
                            "description": "Metric name or PromQL query"
                        },
                        "algorithm": {
                            "type": "string",
                            "enum": ["isolation_forest", "prophet", "zscore"],
                            "description": "Anomaly detection algorithm"
                        },
                        "sensitivity": {
                            "type": "number",
                            "minimum": 0.01,
                            "maximum": 1.0,
                            "description": "Detection sensitivity (0.01-1.0, lower = more sensitive)"
                        },
                        "lookback_hours": {
                            "type": "integer",
                            "description": "Hours of historical data to analyze"
                        }
                    },
                    "required": ["metric", "algorithm"]
                }
            ),
            MCPTool(
                name="create_alert",
                description="Create a new alert rule with threshold or anomaly-based conditions",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "name": {
                            "type": "string",
                            "description": "Alert name (unique)"
                        },
                        "metric": {
                            "type": "string",
                            "description": "Metric to monitor"
                        },
                        "condition": {
                            "type": "object",
                            "description": "Alert condition (threshold or anomaly)"
                        },
                        "severity": {
                            "type": "string",
                            "enum": ["critical", "warning", "info"],
                            "description": "Alert severity level"
                        },
                        "notification_channels": {
                            "type": "array",
                            "items": {"type": "string"},
                            "description": "Email addresses for notifications"
                        }
                    },
                    "required": ["name", "metric", "condition"]
                }
            ),
            MCPTool(
                name="list_alerts",
                description="List configured alert rules, optionally filtered by status or severity",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "status": {
                            "type": "string",
                            "enum": ["all", "triggered", "resolved", "suppressed"],
                            "description": "Filter by alert status"
                        },
                        "severity": {
                            "type": "string",
                            "enum": ["critical", "warning", "info"],
                            "description": "Filter by severity level"
                        }
                    }
                }
            ),
            MCPTool(
                name="check_alert",
                description="Manually check if an alert should trigger based on current metric values",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "alert_id": {
                            "type": "integer",
                            "description": "Alert ID to check"
                        }
                    },
                    "required": ["alert_id"]
                }
            )
        ]
        
        logger.info(f"Listed {len(tools)} MCP tools")
        return {"tools": [tool.model_dump() for tool in tools]}
    
    async def handle_call_tool(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute tool calls"""
        name = params.get("name")
        arguments = params.get("arguments", {})
        
        try:
            if name == "query_metrics":
                result = await self._tool_query_metrics(arguments)
            elif name == "detect_anomalies":
                result = await self._tool_detect_anomalies(arguments)
            elif name == "create_alert":
                result = await self._tool_create_alert(arguments)
            elif name == "list_alerts":
                result = await self._tool_list_alerts(arguments)
            elif name == "check_alert":
                result = await self._tool_check_alert(arguments)
            else:
                raise MCPError(MCPErrorCode.INVALID_PARAMS, f"Unknown tool: {name}")
            
            return {
                "content": [{
                    "type": "text",
                    "text": str(result)
                }]
            }
        
        except Exception as e:
            logger.error(f"Error calling tool {name}: {e}")
            raise MCPError(MCPErrorCode.INTERNAL_ERROR, str(e))
    
    # Tool implementations
    async def _tool_query_metrics(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Query Prometheus metrics"""
        query = args.get("query")
        if not query:
            raise MCPError(MCPErrorCode.INVALID_PARAMS, "Missing query parameter")
        
        result = await self.prom_client.query(query)
        return result
    
    async def _tool_detect_anomalies(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Detect anomalies in metrics"""
        metric = args.get("metric")
        algorithm = args.get("algorithm", "isolation_forest")
        sensitivity = args.get("sensitivity", 0.1)
        lookback_hours = args.get("lookback_hours", 24)
        
        if not metric:
            raise MCPError(MCPErrorCode.INVALID_PARAMS, "Missing metric parameter")
        
        result = await self.anomaly_detector.detect_anomalies(
            metric=metric,
            algorithm=algorithm,
            sensitivity=sensitivity,
            lookback_hours=lookback_hours,
            prom_client=self.prom_client
        )
        return result
    
    async def _tool_create_alert(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Create new alert"""
        name = args.get("name")
        metric = args.get("metric")
        condition = args.get("condition")
        severity = args.get("severity", "warning")
        notification_channels = args.get("notification_channels", [])
        
        if not all([name, metric, condition]):
            raise MCPError(MCPErrorCode.INVALID_PARAMS, "Missing required parameters")
        
        result = self.alert_manager.create_alert(
            name=name,
            metric=metric,
            condition=condition,
            severity=severity,
            notification_channels=notification_channels
        )
        return result
    
    async def _tool_list_alerts(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """List alerts"""
        status = args.get("status", "all")
        severity = args.get("severity")
        
        alerts = self.alert_manager.list_alerts(status=status, severity=severity)
        return {"alerts": alerts, "count": len(alerts)}
    
    async def _tool_check_alert(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Check alert"""
        alert_id = args.get("alert_id")
        if alert_id is None:
            raise MCPError(MCPErrorCode.INVALID_PARAMS, "Missing alert_id parameter")
        
        result = await self.alert_manager.check_alert(alert_id)
        return result
