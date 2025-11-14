# Model Context Protocol (MCP) Implementation

## Overview

This service now implements **Anthropic's Model Context Protocol (MCP)**, allowing AI assistants (like Claude) to interact with your observability platform as a data source.

## What is MCP?

**Model Context Protocol** is a standard protocol that enables AI assistants to:
- Access external data sources (Resources)
- Execute actions (Tools)
- Use structured prompts (Prompts)

```
┌─────────────┐         ┌──────────────────┐         ┌────────────────┐
│ AI Assistant│ ◄─MCP──►│ MCP Server       │ ◄─────► │ Prometheus     │
│ (Claude/LLM)│         │ (This Service)   │         │ Metrics/Alerts │
└─────────────┘         └──────────────────┘         └────────────────┘
```

## MCP Endpoints

### `/api/v1/mcp`
Main MCP endpoint (JSON-RPC 2.0)

### `/api/v1/mcp/info`
Server information and capabilities

## Resources

MCP Resources represent read-only data:

### 1. Metrics Catalog
```
URI: resource://metrics/catalog
Description: Complete list of Prometheus metrics
```

### 2. Individual Metrics
```
URI: resource://metrics/{metric_name}
Example: resource://metrics/node_cpu_seconds_total
Description: Time series data for specific metric
```

### 3. Active Alerts
```
URI: resource://alerts/active
Description: Currently triggered alerts
```

## Tools

MCP Tools allow AI assistants to execute actions:

### 1. `query_metrics`
Query Prometheus with PromQL

**Parameters:**
- `query` (required): PromQL expression
- `time` (optional): Unix timestamp
- `start`, `end`, `step` (optional): Range query parameters

**Example:**
```json
{
  "name": "query_metrics",
  "arguments": {
    "query": "rate(node_cpu_seconds_total[5m])"
  }
}
```

### 2. `detect_anomalies`
Run anomaly detection on metrics

**Parameters:**
- `metric` (required): Metric name or PromQL
- `algorithm` (required): `isolation_forest`, `prophet`, or `zscore`
- `sensitivity` (optional): 0.01-1.0 (default: 0.1)
- `lookback_hours` (optional): Historical data window

**Example:**
```json
{
  "name": "detect_anomalies",
  "arguments": {
    "metric": "node_cpu_seconds_total",
    "algorithm": "isolation_forest",
    "sensitivity": 0.05
  }
}
```

### 3. `create_alert`
Create new alert rule

**Parameters:**
- `name` (required): Alert name
- `metric` (required): Metric to monitor
- `condition` (required): Alert condition object
- `severity` (optional): `critical`, `warning`, or `info`
- `notification_channels` (optional): Email addresses

**Example:**
```json
{
  "name": "create_alert",
  "arguments": {
    "name": "High CPU Usage",
    "metric": "node_cpu_utilisation",
    "condition": {
      "type": "threshold",
      "operator": ">",
      "value": 0.8
    },
    "severity": "warning",
    "notification_channels": ["alerts@company.com"]
  }
}
```

### 4. `list_alerts`
List configured alerts

**Parameters:**
- `status` (optional): `all`, `triggered`, `resolved`, `suppressed`
- `severity` (optional): `critical`, `warning`, `info`

### 5. `check_alert`
Manually check if alert should trigger

**Parameters:**
- `alert_id` (required): Alert ID to check

## Usage Examples

### Python Client

```python
from mcp_client_example import MCPClient

# Initialize client
client = MCPClient("http://10.7.254.20:30082/api/v1")
client.initialize()

# List resources
resources = client.list_resources()

# Query metrics
result = client.query_metrics("up")

# Detect anomalies
anomalies = client.detect_anomalies(
    metric="node_cpu_seconds_total",
    algorithm="isolation_forest",
    sensitivity=0.1
)

# Create alert
alert = client.create_alert(
    name="High Memory",
    metric="node_memory_usage",
    threshold=0.9,
    operator=">"
)
```

### curl Examples

**Initialize Session:**
```bash
curl -X POST http://10.7.254.20:30082/api/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "0.1.0",
      "clientInfo": {"name": "test-client", "version": "1.0.0"}
    }
  }'
```

**List Tools:**
```bash
curl -X POST http://10.7.254.20:30082/api/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/list",
    "params": {}
  }'
```

**Call Tool:**
```bash
curl -X POST http://10.7.254.20:30082/api/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "tools/call",
    "params": {
      "name": "query_metrics",
      "arguments": {"query": "up"}
    }
  }'
```

## Claude Desktop Integration

Add to Claude Desktop config (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "observability": {
      "command": "curl",
      "args": [
        "-X", "POST",
        "http://10.7.254.20:30082/api/v1/mcp",
        "-H", "Content-Type: application/json",
        "-d", "@-"
      ]
    }
  }
}
```

Now Claude can:
- Query your Prometheus metrics
- Detect anomalies in your infrastructure
- Create and manage alerts
- Access metric catalogs and active alerts

## Protocol Specification

This implementation follows the [Model Context Protocol specification](https://spec.modelcontextprotocol.io/).

**Supported MCP Methods:**
- `initialize` - Initialize session
- `resources/list` - List available resources
- `resources/read` - Read resource content
- `tools/list` - List available tools
- `tools/call` - Execute tool

**Protocol:** JSON-RPC 2.0  
**Transport:** HTTP POST  
**Content-Type:** application/json

## Testing

Run the example client:
```bash
cd platform-service-v2/svcs/mcp-query-service
python3 mcp_client_example.py
```

Check server info:
```bash
curl http://10.7.254.20:30082/api/v1/mcp/info
```

## Benefits

1. **AI Integration**: Let Claude/GPT query and analyze your metrics
2. **Natural Language**: Ask questions like "Show me CPU anomalies" 
3. **Automation**: AI can create alerts based on patterns
4. **Standardized**: Uses industry-standard MCP protocol
5. **Extensible**: Easy to add new tools and resources

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    AI Assistant                         │
│                  (Claude / GPT-4)                       │
└────────────────────┬────────────────────────────────────┘
                     │ MCP Protocol (JSON-RPC 2.0)
                     ↓
┌─────────────────────────────────────────────────────────┐
│              ObservabilityMCPServer                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │  Resources   │  │    Tools     │  │   Prompts    │ │
│  │  (Metrics)   │  │  (Query/AI)  │  │   (Future)   │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└────────────┬────────────────┬───────────────────────────┘
             │                │
             ↓                ↓
┌─────────────────┐  ┌──────────────────┐
│   Prometheus    │  │  Alert Manager   │
│   (Metrics DB)  │  │  Anomaly Detect  │
└─────────────────┘  └──────────────────┘
```

---

**Note:** This is a full MCP implementation, not just naming. The service now exposes Prometheus metrics, anomaly detection, and alerting through the standardized Model Context Protocol interface.
