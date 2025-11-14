# MCP Tools User Guide

## What is MCP (Model Context Protocol)?

**MCP Tools** provide a standardized interface for AI assistants to interact with your observability platform. Instead of manually clicking through dashboards, AI systems can programmatically:

- Query metrics
- Detect anomalies  
- Manage alerts
- Access system resources

Think of it as **"an API designed for AI"** - allowing smart agents to understand and act on your infrastructure data.

---

## Available Tools

### 🔍 `query_metrics`
**Purpose**: Execute PromQL queries to fetch metrics data

**Arguments**:
- `query` (string, required): PromQL query expression
- `time` (string, optional): Specific timestamp for instant queries

**Example**:
```json
{
  "query": "rate(node_cpu_seconds_total[5m])",
  "time": "2025-11-14T10:30:00Z"
}
```

**Use Case**: An AI can ask "What's the current CPU usage?" and automatically translate that to a PromQL query.

---

### 📊 `detect_anomalies`
**Purpose**: Run anomaly detection algorithms on time-series metrics

**Arguments**:
- `metric` (string, required): Metric name to analyze
- `algorithm` (string, optional): `isolation_forest`, `statistical`, `prophet` (default: `isolation_forest`)
- `sensitivity` (float, optional): Detection sensitivity 0.01-1.0, lower = more sensitive (default: 0.1)
- `lookback_hours` (integer, optional): Hours of historical data to analyze (default: 24)

**Example**:
```json
{
  "metric": "node_cpu_seconds_total",
  "algorithm": "isolation_forest",
  "sensitivity": 0.1
}
```

**Use Case**: "Automatically detect unusual spikes in memory usage over the last 6 hours"

---

### 🔔 `create_alert`
**Purpose**: Create new alert rules programmatically

**Arguments**:
- `name` (string, required): Alert rule name
- `metric` (string, required): Metric to monitor
- `condition` (object, required): Alert trigger condition
  - `type`: `threshold` or `anomaly`
  - `operator`: `>`, `<`, `==`, `!=`
  - `value`: Threshold value
- `severity` (string, optional): `critical`, `warning`, `info` (default: `warning`)
- `notification_channels` (array, optional): List of notification channels

**Example**:
```json
{
  "name": "High CPU Alert",
  "metric": "node_cpu_usage",
  "condition": {
    "type": "threshold",
    "operator": ">",
    "value": 80
  },
  "severity": "critical"
}
```

**Use Case**: "Create an alert if CPU exceeds 80% for any node"

---

### 📋 `list_alerts`
**Purpose**: Get currently configured alert rules

**Arguments**:
- `status` (string, optional): Filter by status (`active`, `firing`, `resolved`)
- `severity` (string, optional): Filter by severity level

**Example**:
```json
{
  "status": "firing",
  "severity": "critical"
}
```

**Use Case**: "Show me all critical alerts that are currently firing"

---

### ✅ `check_alert`
**Purpose**: Manually trigger an alert evaluation

**Arguments**:
- `alert_id` (integer, required): ID of the alert to check

**Example**:
```json
{
  "alert_id": 42
}
```

**Use Case**: "Check if alert #42 should be triggered right now based on current metrics"

---

## How AI Assistants Use MCP Tools

### Example Workflow

**User asks AI**: _"Are there any CPU anomalies in the last hour?"_

**AI breaks this down**:
1. Calls `query_metrics` to get CPU data: `rate(node_cpu_seconds_total{mode!="idle"}[1h])`
2. Calls `detect_anomalies` with `metric="node_cpu_seconds_total"` and `lookback_hours=1`
3. Analyzes results and responds: _"Yes, detected 3 anomalies on node-2 at 10:15, 10:32, and 10:47 with CPU spikes above 95%"_

---

## Testing MCP Tools in the UI

1. Go to **MCP Tools** tab in the UI
2. Select a tool from the sidebar (e.g., `detect_anomalies`)
3. Fill in the **Tool Arguments** JSON:
   ```json
   {
     "metric": "node_cpu_seconds_total",
     "algorithm": "isolation_forest",
     "sensitivity": 0.1
   }
   ```
4. Click **Execute Tool**
5. View the **Tool Output** response

---

## Integration with AI Assistants

### Claude Desktop / API
Configure your Claude Desktop to connect to the MCP server:

```json
{
  "mcp_servers": {
    "observability": {
      "url": "http://10.7.254.20:30082/api/v1/mcp",
      "name": "Observability Platform"
    }
  }
}
```

### Custom AI Agents
Make POST requests to `/api/v1/mcp` endpoint:

```bash
curl -X POST http://10.7.254.20:30082/api/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "query_metrics",
      "arguments": {
        "query": "up"
      }
    }
  }'
```

---

## Benefits of MCP

✅ **Automation**: AI can monitor and respond to issues without human intervention  
✅ **Natural Language**: Ask questions in plain English instead of learning PromQL  
✅ **Proactive**: AI can detect patterns and anomalies humans might miss  
✅ **Consistent**: Standardized protocol works across different AI platforms  
✅ **Efficient**: Reduces time from "noticed problem" to "root cause analysis"

---

## Limitations

⚠️ **Current Limitations**:
- `detect_anomalies` tool in MCP provides simplified results; use the full `/api/v1/anomaly/detect` endpoint for detailed analysis with charts
- Requires network access to the platform
- AI responses depend on data quality and query accuracy

---

## Need Help?

- **API Documentation**: http://10.7.254.20:30082/docs
- **MCP Specification**: https://spec.modelcontextprotocol.io/
- **Test MCP Tools**: Use the "MCP Tools" tab in the UI to experiment with different tool calls
