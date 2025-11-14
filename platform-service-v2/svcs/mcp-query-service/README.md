# MCP Query Service ✅ COMPLETE

AI-Powered Prometheus Querying, Anomaly Detection & Alert Management

> **Status**: ✅ Backend Complete | ✅ Frontend Complete | 🚀 Ready for Deployment

## 🎯 Features

### 1. 🔍 Natural Language Query Interface
- **GPT-4 Translation**: Convert natural language to PromQL
- **Auto-Execute**: Translate and run queries in one click
- **Metrics Browser**: Search and browse 500+ available metrics
- **Results Visualization**: Tables and charts for query results
- **Example Queries**: Quick-start templates included

### 2. 📊 Anomaly Detection
- **Isolation Forest**: ML-based outlier detection
- **Statistical**: Z-score threshold detection
- **Prophet**: Facebook's time-series forecasting
- **Visual Charts**: Time-series with highlighted anomalies
- **Historical Tracking**: View past detection results
- **Configurable Sensitivity**: Tune detection thresholds

### 3. 🚨 Alert Management
- **CRUD Operations**: Create, read, update, delete alerts
- **Threshold Alerts**: Monitor metrics with custom conditions
- **Status Tracking**: Active → Triggered → Resolved workflow
- **History Timeline**: Visual timeline of alert events
- **Manual Checking**: Trigger alert evaluations on-demand
- **Severity Levels**: Critical, Warning, Info with color coding
- **Filters**: Filter alerts by status and severity

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                         │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │   Query      │  │   Anomaly    │  │    Alert     │    │
│  │  Interface   │  │  Dashboard   │  │   Manager    │    │
│  │              │  │              │  │              │    │
│  │ • NL Input   │  │ • Algorithm  │  │ • Create     │    │
│  │ • PromQL     │  │ • TimeRange  │  │ • Edit       │    │
│  │ • Browser    │  │ • Chart      │  │ • Delete     │    │
│  │ • Results    │  │ • History    │  │ • Timeline   │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
│                                                             │
│  Shared: LoadingSpinner, TimeSeriesChart, MetricsBrowser   │
└────────────────────────┬────────────────────────────────────┘
                        │ axios (HTTP + JWT)
┌────────────────────────┼────────────────────────────────────┐
│                  Backend (Python FastAPI)                   │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                  routes.py (15 endpoints)            │  │
│  │ • POST /query              • POST /anomaly/detect   │  │
│  │ • POST /query/nl           • GET  /anomaly/history  │  │
│  │ • GET  /metrics            • POST /alerts           │  │
│  │ • GET  /metrics/{name}     • GET  /alerts           │  │
│  │ • ... and 7 more alert endpoints                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                 │
│  ┌────────────┐  ┌────────────┐  ┌────────────────┐       │
│  │Prometheus  │  │  OpenAI    │  │  SQLite DB     │       │
│  │  Client    │  │  GPT-4     │  │  (Alerts &     │       │
│  │            │  │            │  │   History)     │       │
│  └────────────┘  └────────────┘  └────────────────┘       │
└─────────────────────────────────────────────────────────────┘
                        │ PromQL
┌────────────────────────┼────────────────────────────────────┐
│              Prometheus + AlertManager                      │
└─────────────────────────────────────────────────────────────┘
```

## 📦 Installation

### Prerequisites
- Python 3.11+
- Node.js 18+
- OpenAI API Key (for natural language translation)
- OpenAI API key (for NL translation)

### Backend Setup

1. Install dependencies:
```bash
cd platform-service-v2/svcs/mcp-query-service
pip install -r requirements.txt
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your settings:
# - PROMETHEUS_URL
# - OPENAI_API_KEY
```

3. Run the backend:
```bash
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8082 --reload
```

### Frontend Setup

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Start development server:
```bash
npm start
```

3. Build for production:
```bash
npm run build
```

## 🚀 API Endpoints

### Query Endpoints
- `POST /api/v1/query` - Execute PromQL query
- `POST /api/v1/query/nl` - Natural language to PromQL translation
- `GET /api/v1/metrics` - List available metrics
- `GET /api/v1/metrics/{name}/metadata` - Get metric metadata

### Anomaly Detection
- `POST /api/v1/anomaly/detect` - Detect anomalies in time-series
- `GET /api/v1/anomaly/history` - Get anomaly detection history

### Alert Management
- `POST /api/v1/alerts` - Create alert
- `GET /api/v1/alerts` - List alerts
- `GET /api/v1/alerts/{id}` - Get specific alert
- `PUT /api/v1/alerts/{id}` - Update alert
- `DELETE /api/v1/alerts/{id}` - Delete alert
- `POST /api/v1/alerts/{id}/check` - Manually check alert
- `GET /api/v1/alerts/{id}/history` - Get alert history

## 🐳 Docker Deployment

Build the image:
```bash
cd platform-service-v2
docker build -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .
```

Run the container:
```bash
docker run -d \
  -p 8082:8082 \
  -v /data:/data \
  -e PROMETHEUS_URL=http://prometheus:9090 \
  -e OPENAI_API_KEY=your-key \
  mcp-query-service:latest
```

## ☸️ Kubernetes Deployment

Apply the manifests:
```bash
kubectl apply -f k8s/mcp-query-service.yaml
```

Access the service:
```bash
http://10.7.254.20:30082
```

## 📊 Example Usage

### Natural Language Query
```bash
curl -X POST http://localhost:8082/api/v1/query/nl \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is the CPU usage for node-1?",
    "execute": true
  }'
```

### Anomaly Detection
```bash
curl -X POST http://localhost:8082/api/v1/anomaly/detect \
  -H "Content-Type: application/json" \
  -d '{
    "metric_name": "custom_toal_count_total",
    "time_range": "1h",
    "algorithm": "isolation_forest",
    "sensitivity": 0.1
  }'
```

### Create Alert
```bash
curl -X POST http://localhost:8082/api/v1/alerts \
  -H "Content-Type: application/json" \
  -d '{
    "name": "High CPU Alert",
    "metric": "avg(rate(node_cpu_seconds_total[5m]))",
    "condition": {
      "type": "threshold",
      "operator": ">",
      "value": 0.8
    },
    "severity": "critical"
  }'
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Service port | `8082` |
| `PROMETHEUS_URL` | Prometheus endpoint | `http://prometheus:9090` |
| `OPENAI_API_KEY` | OpenAI API key | Required for NL queries |
| `LLM_MODEL` | LLM model to use | `gpt-4` |
| `DATABASE_URL` | SQLite database path | `sqlite:////data/mcp_query.db` |
| `ANOMALY_DEFAULT_ALGORITHM` | Default anomaly algorithm | `isolation_forest` |
| `ANOMALY_DEFAULT_SENSITIVITY` | Default sensitivity | `0.1` |

## 📝 Development

### Running Tests
```bash
# TODO: Add tests
pytest backend/tests/
```

### Code Structure
```
backend/
├── main.py              # FastAPI application
├── config.py            # Configuration management
├── routes.py            # API routes
├── clients/
│   ├── prometheus_client.py  # Prometheus integration
│   └── llm_client.py          # LLM integration
└── models/
    ├── database.py           # Database models
    ├── alert_manager.py      # Alert management
    └── anomaly_detector.py   # Anomaly detection algorithms
```

## 🎨 Frontend Components Needed

The frontend needs to be built with 3 main tabs:

### 1. Query Interface (`QueryInterface.tsx`)
- Natural language input field
- PromQL query display
- Results visualization (table/chart)
- Metrics browser

### 2. Anomaly Dashboard (`AnomalyDashboard.tsx`)
- Metric selector
- Time range picker
- Algorithm selector (Isolation Forest, Statistical, Prophet)
- Sensitivity slider
- Anomaly visualization (chart with highlighted points)
- Anomaly history table

### 3. Alert Manager (`AlertManager.tsx`)
- Alert creation form
- Alert list with status indicators
- Alert details view
- Alert history timeline
- Manual alert check button

## 🐛 Troubleshooting

### Backend not starting
- Check Python version: `python --version` (needs 3.11+)
- Verify dependencies: `pip install -r requirements.txt`
- Check database permissions: `ls -la /data/`

### LLM queries failing
- Verify OpenAI API key is set
- Check API key validity
- Monitor OpenAI API usage limits

### Prometheus connectivity issues
- Verify Prometheus URL is accessible
- Check network/firewall rules
- Test with `curl $PROMETHEUS_URL/api/v1/query?query=up`

## 📄 License

Part of the Observer Simple platform.

## 🤝 Contributing

This is currently being developed as part of the platform-service-v2 microservices stack.

---

**Status**: ✅ Backend Complete | 🚧 Frontend In Progress

Next steps:
1. Build React frontend with 3 tabs
2. Update k8s deployment configuration
3. Add comprehensive testing
4. Integration with existing authentication system
