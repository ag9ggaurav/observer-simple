# MCP Query Service - Quick Start Guide

## 🚀 Getting Started

### Install Dependencies
```powershell
cd c:\Users\AbhishekGaurav\Development\observe-simple\platform-service-v2\svcs\mcp-query-service\frontend
npm install
```

### Run Development Server
```powershell
# Start backend (in one terminal)
cd c:\Users\AbhishekGaurav\Development\observe-simple\platform-service-v2\svcs\mcp-query-service
.\run-dev.ps1

# Start frontend (in another terminal)
cd frontend
npm start
```

Access at: http://localhost:3002

---

## 📖 User Guide

### Tab 1: 🔍 Query Interface

**Natural Language Queries:**
1. Type your question in plain English
   - Example: "Show CPU usage for all nodes"
2. Click **"Translate & Execute"** to get results immediately
   - OR click **"Translate to PromQL"** to see the query first

**Manual PromQL Queries:**
1. Enter PromQL directly in the bottom textarea
2. Click **"Execute Query"** to run it

**Using the Metrics Browser:**
- Browse available metrics in the right sidebar
- Click any metric to copy it to the PromQL field
- Use search box to filter metrics

---

### Tab 2: 📊 Anomaly Detection

**Detect Anomalies:**
1. Select a metric from the dropdown
2. Choose time range (15m to 7 days)
3. Select detection algorithm:
   - **Isolation Forest** - Best for general anomalies
   - **Statistical** - Fast, threshold-based
   - **Prophet** - Good for seasonal patterns
4. Adjust sensitivity slider (higher = more anomalies)
5. Click **"Detect Anomalies"**

**View Results:**
- See 4 stat cards with summary
- Chart shows time series with red markers for anomalies
- Table lists top 20 anomaly points with scores
- History panel shows past detections

---

### Tab 3: 🚨 Alert Manager

**Create an Alert:**
1. Click **"Create Alert"** button
2. Fill in the form:
   - **Name**: Descriptive name (e.g., "High CPU Alert")
   - **Metric**: PromQL query (use dropdown to quick-select)
   - **Operator**: Choose comparison (>, <, >=, <=, ==)
   - **Threshold**: Numeric value to compare against
   - **Severity**: Critical (red), Warning (yellow), or Info (blue)
   - **Channels**: Comma-separated notification channels (optional)
3. Click **"Create Alert"**

**Manage Alerts:**
- **Filter**: Use status/severity dropdowns to filter list
- **Check Now** (▶️): Manually trigger alert evaluation
- **Edit** (✏️): Modify alert settings
- **Delete** (🗑️): Remove alert
- **View Details**: Click alert card to see history timeline

**Understanding Alert Status:**
- ⚪ **Active**: Alert is monitoring but not triggered
- 🔴 **Triggered**: Alert condition met, needs attention
- 🟢 **Resolved**: Previously triggered, now back to normal

---

## 💡 Tips & Tricks

### Query Interface
- Use example queries as templates - click them to populate the input
- Combine natural language with manual edits in PromQL field
- Check metrics browser for available metrics before querying

### Anomaly Detection
- Start with Isolation Forest (most reliable)
- Lower sensitivity (0.05-0.1) for fewer false positives
- Higher sensitivity (0.2-0.5) to catch subtle anomalies
- Use longer time ranges (24h-7d) for Prophet algorithm

### Alert Manager
- Set both Warning and Critical thresholds using two separate alerts
- Use descriptive names to identify alerts quickly
- Check alerts manually after creation to verify they work
- Review history timeline to tune threshold values

---

## 🔧 Troubleshooting

### "Failed to fetch metrics"
**Cause**: Backend not running or Prometheus unreachable  
**Fix**: 
1. Check backend is running: http://localhost:8082/health
2. Verify Prometheus URL in backend/.env

### "Failed to translate query"
**Cause**: OpenAI API key not configured  
**Fix**: Add OPENAI_API_KEY to backend/.env file

### "Authentication Required" page
**Cause**: No JWT token in localStorage  
**Fix**: Login via Home Service (port 30080) first, then navigate to MCP

### Charts not displaying
**Cause**: recharts not installed  
**Fix**: Run `npm install` in frontend directory

### Empty results after query
**Cause**: No data in Prometheus for that metric/timeframe  
**Fix**: 
1. Try a different time range
2. Check metric exists: http://localhost:8082/api/v1/metrics
3. Verify data in Prometheus: http://10.7.254.20:30090

---

## 🎯 Example Workflows

### Workflow 1: Investigate High CPU
1. Go to **Query Interface** tab
2. Type: "Show CPU usage over last hour"
3. Click **"Translate & Execute"**
4. Review results, note any spikes
5. Switch to **Anomaly Detection** tab
6. Select the CPU metric
7. Choose 1h time range, Isolation Forest
8. Click **"Detect Anomalies"** to identify exact spike times

### Workflow 2: Set Up Monitoring
1. Go to **Query Interface** tab
2. Browse metrics in sidebar
3. Find metric to monitor (e.g., `http_requests_total`)
4. Test query to see current values
5. Switch to **Alert Manager** tab
6. Click **"Create Alert"**
7. Name: "High Request Rate"
8. Metric: `rate(http_requests_total[5m])`
9. Operator: `>`, Value: `100`
10. Severity: Warning
11. Create and click **Check Now** to test

### Workflow 3: Analyze Anomaly Pattern
1. Go to **Anomaly Detection** tab
2. Select problematic metric
3. Choose 7d time range for historical view
4. Run Statistical detection (fast)
5. Review anomaly percentage in stats
6. If >5%, switch to **Alert Manager**
7. Create alert for that metric with appropriate threshold
8. Set up notification channels for the team

---

## 📊 Understanding the UI

### Color Codes
- **Blue** (#007bff): Primary actions, links, active tabs
- **Red** (#dc3545): Critical alerts, anomalies, errors
- **Yellow** (#ffc107): Warnings, anomaly scores
- **Green** (#28a745): Success, resolved alerts
- **Gray** (#6c757d): Secondary actions, disabled states

### Icons
- 🔍 Query / Search
- 📊 Charts / Analytics
- 🚨 Alerts / Warnings
- ⚠️ Anomalies
- 🔴 Critical / Triggered
- 🟡 Warning
- 🟢 Resolved / OK
- ⚪ Active / Monitoring
- ▶️ Execute / Check
- ✏️ Edit
- 🗑️ Delete
- 🔄 Refresh
- 📈 Metrics
- 📜 History
- 🌲 Isolation Forest
- 📊 Statistical
- 🔮 Prophet

---

## 🔗 Quick Links

- **API Documentation**: http://localhost:8082/docs
- **Health Check**: http://localhost:8082/health
- **Metrics List**: http://localhost:8082/api/v1/metrics
- **Prometheus**: http://10.7.254.20:30090
- **Grafana**: http://10.7.254.20:30300

---

## 📞 Need Help?

Check the full documentation:
- **Backend README**: `backend/README.md`
- **Frontend Details**: `FRONTEND_COMPLETE.md`
- **Implementation Status**: `IMPLEMENTATION_STATUS.md`

---

**Happy Monitoring! 🎉**
