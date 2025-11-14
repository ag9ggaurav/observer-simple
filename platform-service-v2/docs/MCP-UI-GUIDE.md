# MCP Tools UI - Quick Reference

## Overview
The MCP Tools UI provides a web interface to interact with the Model Context Protocol implementation, allowing you to explore and execute MCP tools directly from the browser.

## Accessing the UI

Navigate to: **http://10.7.254.20:30082/mcp**

Or click the **🤖 MCP Tools** tab in the navigation bar.

## Features

### 1. Server Information
- View MCP server name, version, and protocol version
- See supported capabilities (resources, tools, prompts)
- Quick status check of the MCP implementation

### 2. Resources Tab 📦
Browse available MCP resources:
- **Metrics Catalog** (`resource://metrics/catalog`) - All Prometheus metrics
- **Individual Metrics** (`resource://metrics/{name}`) - Specific metric data
- **Active Alerts** (`resource://alerts/active`) - Currently triggered alerts

### 3. Tools Tab 🔧
Execute MCP tools interactively:

#### Available Tools:

**query_metrics**
- Execute PromQL queries
- Example: `{"query": "up"}`

**detect_anomalies**
- Run ML anomaly detection
- Example: `{"metric": "node_cpu_seconds_total", "algorithm": "isolation_forest", "sensitivity": 0.1}`

**create_alert**
- Create new alert rules
- Example: `{"name": "High CPU", "metric": "cpu_usage", "condition": {"type": "threshold", "operator": ">", "value": 0.8}}`

**list_alerts**
- List configured alerts
- Example: `{"status": "all"}`

**check_alert**
- Manually check alert status
- Example: `{"alert_id": "1"}`

## How to Use

### Step 1: Select a Tool
Click on any tool in the left panel to view its details.

### Step 2: Review Input Schema
The tool's input schema shows required and optional parameters with types.

### Step 3: Edit Tool Arguments
The JSON editor is pre-filled with example arguments. Modify as needed:
```json
{
  "query": "rate(node_cpu_seconds_total[5m])"
}
```

### Step 4: Execute Tool
Click **▶️ Execute Tool** button to run the tool with your arguments.

### Step 5: View Output
The tool output appears below with full JSON response including:
- Result data
- Status codes
- Error messages (if any)

## Example Workflows

### Query Prometheus Metrics
1. Select `query_metrics` tool
2. Enter query: `{"query": "up"}`
3. Execute to see all targets' up/down status

### Detect CPU Anomalies
1. Select `detect_anomalies` tool
2. Configure:
   ```json
   {
     "metric": "node_cpu_seconds_total",
     "algorithm": "isolation_forest",
     "sensitivity": 0.05
   }
   ```
3. Execute to find anomalous CPU patterns

### Create Alert
1. Select `create_alert` tool
2. Define alert:
   ```json
   {
     "name": "High Memory Usage",
     "metric": "node_memory_usage_percent",
     "condition": {
       "type": "threshold",
       "operator": ">",
       "value": 90
     },
     "severity": "warning",
     "notification_channels": ["alerts@company.com"]
   }
   ```
3. Execute to create the alert

## UI Components

### Server Info Card (Purple Gradient)
- Displays MCP server metadata
- Shows protocol version and capabilities
- Always visible at top of page

### Tools List (Left Panel)
- All available MCP tools
- Click to select and view details
- Selected tool is highlighted

### Tool Executor (Right Panel)
- Tool name and execute button
- Input schema documentation
- JSON arguments editor
- Output display area
- Error messages

### Resources List
- Grid view of all resources
- Resource URI, MIME type, description
- Hover for details

## Tips

1. **JSON Validation**: The UI validates JSON before sending. Fix any syntax errors.
2. **Example Values**: Each tool has pre-filled examples to get started quickly.
3. **Error Handling**: Errors show in red box below the output area.
4. **Copy Results**: Click the output JSON to select and copy results.
5. **Keyboard Shortcut**: Ctrl+Enter in the JSON editor executes the tool.

## Integration with AI

This same MCP interface is what AI assistants (like Claude) use to:
- Query your metrics
- Detect anomalies
- Create and manage alerts
- Access observability data

The UI lets you test these interactions before integrating with AI systems.

## Troubleshooting

**"Loading MCP server..." never completes**
- Check backend is running: `kubectl get pods | grep mcp-query`
- Verify `/api/v1/mcp/info` endpoint is accessible

**Tool execution fails**
- Verify JSON syntax in arguments
- Check tool schema for required parameters
- Review error message for specific issue

**Empty resources/tools list**
- Backend may not be fully initialized
- Refresh the page
- Check browser console for errors

## API Endpoints Used

The UI interacts with these backend endpoints:
- `GET /api/v1/mcp/info` - Server information
- `POST /api/v1/mcp` - JSON-RPC 2.0 MCP calls
  - Method: `resources/list`
  - Method: `tools/list`
  - Method: `tools/call`

## Next Steps

1. **Explore Resources**: Browse the metrics catalog to see what's available
2. **Test Tools**: Try each tool with different parameters
3. **Create Alerts**: Set up monitoring for your infrastructure
4. **Integrate AI**: Use Claude Desktop with this MCP server
5. **Build Dashboards**: Combine MCP queries with custom visualizations

---

**Related Documentation:**
- [MCP Implementation Guide](./MCP-IMPLEMENTATION.md)
- [MCP Protocol Specification](https://spec.modelcontextprotocol.io/)
- [Python Client Example](../mcp_client_example.py)
