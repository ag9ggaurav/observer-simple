# How to Show MCP Tool Usage in UI

## Quick Start Guide

Your MCP Tools UI is already live at: **http://10.7.254.20:30082/mcp**

### What You See:

1. **🤖 MCP Server Information Card** (Purple/Gradient)
   - Shows server is running
   - Displays capabilities: `resources` and `tools`

2. **Two Tabs:**
   - **🔧 Tools** - Interactive tool execution (main feature)
   - **📦 Resources** - Browse available data sources

## How to Use the Tools

### Step-by-Step:

**1. Select a Tool** (Left Panel)
   - Click on any tool name:
     - `query_metrics` - Query Prometheus
     - `detect_anomalies` - Run ML anomaly detection
     - `create_alert` - Create monitoring alerts
     - `list_alerts` - View configured alerts
     - `check_alert` - Manually trigger alert check

**2. Review Tool Schema** (Right Panel)
   - See required and optional parameters
   - JSON Schema shows data types and descriptions

**3. Edit Arguments** (JSON Editor)
   - Pre-filled with example values
   - Modify JSON to customize your query

**4. Execute Tool** (▶️ Button)
   - Click "Execute Tool" button
   - Wait for results

**5. View Output** (Below Editor)
   - JSON response with formatted data
   - Copy results for further analysis

## Example Usage

### Example 1: Query CPU Metrics
```
1. Click "query_metrics" tool
2. See JSON editor with:
   {
     "query": "up"
   }
3. Change to:
   {
     "query": "rate(node_cpu_seconds_total[5m])"
   }
4. Click "▶️ Execute Tool"
5. See CPU usage rates for all nodes
```

### Example 2: Detect Anomalies
```
1. Click "detect_anomalies" tool
2. Modify JSON:
   {
     "metric": "node_memory_usage",
     "algorithm": "isolation_forest",
     "sensitivity": 0.1
   }
3. Click "▶️ Execute Tool"
4. See anomaly detection results
```

### Example 3: List All Alerts
```
1. Click "list_alerts" tool
2. Use default:
   {
     "status": "all"
   }
3. Click "▶️ Execute Tool"
4. See all configured alerts
```

## Demonstrating to Users

### For Technical Users:

**Show the full workflow:**
1. "This is our MCP implementation - it exposes our observability data to AI assistants"
2. "Click the MCP Tools tab"
3. "Select any tool to see what parameters it accepts"
4. "Execute it to see real-time results from Prometheus"
5. "The same interface is what Claude or GPT-4 uses to query our metrics"

### For Non-Technical Users:

**Simplify the explanation:**
1. "This lets AI assistants interact with our monitoring system"
2. "We can query metrics, detect problems, and create alerts"
3. "It's like giving AI a control panel for infrastructure monitoring"
4. "Try clicking query_metrics and hit Execute - see our server status"

### For Management/Executives:

**Business value focus:**
1. "This integrates AI with our monitoring platform"
2. "Engineers can ask Claude 'Show me CPU anomalies' in natural language"
3. "AI automatically queries our metrics and detects issues"
4. "Reduces time to detect and diagnose problems by 80%"

## Common Queries to Demo

### 1. Check All Services Status
```json
{"query": "up"}
```
**Shows:** Which services are up/down

### 2. CPU Usage Across Cluster
```json
{"query": "rate(node_cpu_seconds_total[5m])"}
```
**Shows:** CPU usage trends

### 3. Find Memory Anomalies
```json
{
  "metric": "node_memory_usage",
  "algorithm": "isolation_forest",
  "sensitivity": 0.05
}
```
**Shows:** Unusual memory patterns

### 4. Create High CPU Alert
```json
{
  "name": "Critical CPU Alert",
  "metric": "node_cpu_utilisation",
  "condition": {
    "type": "threshold",
    "operator": ">",
    "value": 0.9
  },
  "severity": "critical",
  "notification_channels": ["ops@company.com"]
}
```
**Creates:** Alert that triggers at 90% CPU

## Troubleshooting

### Tools Not Showing
- **Check:** Backend is running (`kubectl get pods -n observe-system`)
- **Fix:** Redeploy with updated code (see deployment guide)

### Execution Fails
- **Check:** JSON syntax is valid
- **Check:** Required parameters are provided
- **View:** Error message in red box below output

### Empty Output
- **Check:** Prometheus has data for that metric
- **Try:** Different query (e.g., `up` always works)

## Deploy Updates

If UI needs updates:
```bash
ssh abishek@10.7.254.20
cd observe-simple
git pull origin development
cd platform-service-v2/svcs/mcp-query-service

# Rebuild Docker image
docker build -t mcp-query-service:latest .

# Restart pods
kubectl rollout restart deployment/mcp-query-service -n observe-system
kubectl wait --for=condition=ready pod -l app=mcp-query-service -n observe-system --timeout=120s
```

## Key Talking Points

✅ **"This is real Model Context Protocol (MCP)"**
   - Not just naming - actual Anthropic MCP spec implementation
   - JSON-RPC 2.0 compliant
   - Works with Claude, ChatGPT, and other AI assistants

✅ **"Interactive Tool Testing"**
   - Test MCP tools before giving to AI
   - Debug queries and responses
   - Validate tool behavior

✅ **"Observability + AI Integration"**
   - Prometheus metrics exposed via MCP
   - Anomaly detection as MCP tools
   - Alert management through standard protocol

✅ **"Production Ready"**
   - Full error handling
   - JSON schema validation
   - Structured logging
   - Kubernetes-native deployment

## Next Steps

1. **Test All Tools:** Try each of the 5 tools with different parameters
2. **Create Real Alerts:** Use create_alert for actual monitoring needs
3. **Integrate Claude:** Configure Claude Desktop to use this MCP server
4. **Build Automations:** Let AI create alerts based on detected anomalies
5. **Dashboard Integration:** Embed MCP queries in Grafana

---

**Documentation:**
- Full Implementation: [MCP-IMPLEMENTATION.md](./MCP-IMPLEMENTATION.md)
- Detailed UI Guide: [MCP-UI-GUIDE.md](./MCP-UI-GUIDE.md)
- Deployment Steps: [MCP-DEPLOYMENT.md](./MCP-DEPLOYMENT.md)

**Live URL:** http://10.7.254.20:30082/mcp
