"""
Example MCP Client for Observability Platform
Demonstrates how to interact with the MCP server
"""
import requests
import json
from typing import Dict, Any, Optional


class MCPClient:
    """Simple MCP client for testing"""
    
    def __init__(self, base_url: str = "http://localhost:8082/api/v1"):
        self.base_url = base_url
        self.mcp_url = f"{base_url}/mcp"
        self.request_id = 0
        self.session_initialized = False
    
    def _make_request(self, method: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Make MCP JSON-RPC request"""
        self.request_id += 1
        
        request = {
            "jsonrpc": "2.0",
            "id": self.request_id,
            "method": method,
            "params": params or {}
        }
        
        response = requests.post(self.mcp_url, json=request)
        response.raise_for_status()
        
        return response.json()
    
    def initialize(self) -> Dict[str, Any]:
        """Initialize MCP session"""
        result = self._make_request("initialize", {
            "protocolVersion": "0.1.0",
            "clientInfo": {
                "name": "observability-mcp-client",
                "version": "1.0.0"
            }
        })
        self.session_initialized = True
        print("✅ MCP session initialized")
        print(f"   Server: {result['result']['serverInfo']['name']} v{result['result']['serverInfo']['version']}")
        return result
    
    def list_resources(self) -> Dict[str, Any]:
        """List available resources"""
        result = self._make_request("resources/list")
        resources = result.get("result", {}).get("resources", [])
        print(f"\n📦 Found {len(resources)} resources:")
        for r in resources[:10]:  # Show first 10
            print(f"   - {r['name']}: {r['uri']}")
        return result
    
    def read_resource(self, uri: str) -> Dict[str, Any]:
        """Read resource content"""
        result = self._make_request("resources/read", {"uri": uri})
        print(f"\n📄 Resource: {uri}")
        contents = result.get("result", {}).get("contents", [])
        if contents:
            print(f"   Content: {contents[0].get('text', '')[:200]}...")
        return result
    
    def list_tools(self) -> Dict[str, Any]:
        """List available tools"""
        result = self._make_request("tools/list")
        tools = result.get("result", {}).get("tools", [])
        print(f"\n🔧 Found {len(tools)} tools:")
        for t in tools:
            print(f"   - {t['name']}: {t['description']}")
        return result
    
    def call_tool(self, name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Call a tool"""
        result = self._make_request("tools/call", {
            "name": name,
            "arguments": arguments
        })
        print(f"\n🚀 Tool: {name}")
        content = result.get("result", {}).get("content", [])
        if content:
            print(f"   Result: {content[0].get('text', '')[:500]}...")
        return result
    
    def query_metrics(self, query: str) -> Dict[str, Any]:
        """Query Prometheus metrics"""
        return self.call_tool("query_metrics", {"query": query})
    
    def detect_anomalies(self, metric: str, algorithm: str = "isolation_forest", sensitivity: float = 0.1) -> Dict[str, Any]:
        """Detect anomalies in metrics"""
        return self.call_tool("detect_anomalies", {
            "metric": metric,
            "algorithm": algorithm,
            "sensitivity": sensitivity
        })
    
    def create_alert(self, name: str, metric: str, threshold: float, operator: str = ">") -> Dict[str, Any]:
        """Create alert rule"""
        return self.call_tool("create_alert", {
            "name": name,
            "metric": metric,
            "condition": {
                "type": "threshold",
                "operator": operator,
                "value": threshold
            },
            "severity": "warning"
        })
    
    def list_alerts(self, status: str = "all") -> Dict[str, Any]:
        """List alerts"""
        return self.call_tool("list_alerts", {"status": status})


def main():
    """Example usage"""
    print("=" * 60)
    print("MCP Client Example - Observability Platform")
    print("=" * 60)
    
    # Create client
    client = MCPClient("http://10.7.254.20:30082/api/v1")
    
    # Initialize session
    client.initialize()
    
    # List resources
    client.list_resources()
    
    # Read metrics catalog
    client.read_resource("resource://metrics/catalog")
    
    # List tools
    client.list_tools()
    
    # Query metrics
    client.query_metrics("up")
    
    # Detect anomalies
    client.detect_anomalies(
        metric="node_cpu_seconds_total",
        algorithm="isolation_forest",
        sensitivity=0.1
    )
    
    # List alerts
    client.list_alerts()
    
    print("\n" + "=" * 60)
    print("✅ MCP Client Demo Complete!")
    print("=" * 60)


if __name__ == "__main__":
    main()
