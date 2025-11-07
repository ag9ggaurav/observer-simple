# Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          Custom Metrics Platform                            │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                        Platform Service (Pods)                       │  │
│  │                                                                      │  │
│  │  ┌──────────────────┐              ┌──────────────────┐            │  │
│  │  │  Frontend (React)│◄─────────────│   Nginx Reverse  │            │  │
│  │  │                  │              │      Proxy       │            │  │
│  │  │  - Login         │              │                  │            │  │
│  │  │  - Dashboard     │              │   :80            │            │  │
│  │  │  - Onboarding    │              └──────────────────┘            │  │
│  │  │  - Catalog       │                       ▲                      │  │
│  │  └──────────────────┘                       │                      │  │
│  │           │                                  │                      │  │
│  │           │ API Calls                       │                      │  │
│  │           ▼                                  │                      │  │
│  │  ┌──────────────────────────────────────────┴────────────────────┐ │  │
│  │  │          Backend API (Golang + Gin)                           │ │  │
│  │  │                                                                │ │  │
│  │  │  Main Features:                                                │ │  │
│  │  │  - JWT Auth                                                    │ │  │
│  │  │  - Metrics CRUD                                                │ │  │
│  │  │  - Cost Calculator                                             │ │  │
│  │  │  - Team/Service Mgmt                                           │ │  │
│  │  │                                                                │ │  │
│  │  │  ┌──────────────────────────────────────────────────────────┐ │ │  │
│  │  │  │     🔄 Background Syncer (Goroutine)                     │ │ │  │
│  │  │  │                                                          │ │ │  │
│  │  │  │  Every 30s:                                              │ │ │  │
│  │  │  │  1. Query metrics with status='active'                  │ │ │  │
│  │  │  │  2. Generate whitelist YAML                             │ │ │  │
│  │  │  │  3. Update ConfigMap via K8s API ──────────────────┐    │ │ │  │
│  │  │  │  4. Trigger OTel Gateway restart                   │    │ │ │  │
│  │  │  └──────────────────────────────────────────────────────────┘ │ │  │
│  │  │                                       :8080                    │ │  │
│  │  └────────────────────────────────────────────────────────────────┘ │  │
│  │           │                                                          │  │
│  │           │ K8s API (RBAC: ConfigMap update, Deployment patch)      │  │
│  └───────────┼──────────────────────────────────────────────────────────┘  │
│              │                                                              │
│              ▼                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                     Kubernetes Resources                             │  │
│  │                                                                      │  │
│  │  ┌────────────────────────────────────────────────────────────────┐ │  │
│  │  │ ConfigMap: otel-gateway-filter-rules                           │ │  │
│  │  │                                                                │ │  │
│  │  │  whitelist:                                                    │ │  │
│  │  │    - name: "custom_api_requests_total"                         │ │  │
│  │  │      type: "counter"                                           │ │  │
│  │  │      team: "team-1"                                            │ │  │
│  │  │      service: "api-gateway"                                    │ │  │
│  │  │    - name: "application_db_connections"                        │ │  │
│  │  │      ...                                                        │ │  │
│  │  └────────────────────────────────────────────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                  │                                          │
│                                  │ Mount                                    │
│                                  ▼                                          │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    OpenTelemetry Infrastructure                      │  │
│  │                                                                      │  │
│  │  ┌────────────────┐         ┌─────────────────────────────────────┐ │  │
│  │  │ OTel Agent     │         │    OTel Gateway (Deployment)        │ │  │
│  │  │ (DaemonSet)    │         │                                     │ │  │
│  │  │                │         │  Processors:                        │ │  │
│  │  │ Runs on every  │────────►│  1. Memory Limiter                  │ │  │
│  │  │ K8s node       │         │  2. Filter/Whitelist ◄────ConfigMap │ │  │
│  │  │                │         │  3. Filter/Cardinality              │ │  │
│  │  │ OTLP:          │         │  4. Resource (add labels)           │ │  │
│  │  │ - gRPC :4317   │         │  5. MetricTransform                 │ │  │
│  │  │ - HTTP :4318   │         │  6. Batch                           │ │  │
│  │  └────────────────┘         │                                     │ │  │
│  │         ▲                   │  Exporters:                         │ │  │
│  │         │                   │  - Prometheus :9464                 │ │  │
│  │         │                   │  - Logging                          │ │  │
│  │         │                   └──────────────┬──────────────────────┘ │  │
│  └─────────┼──────────────────────────────────┼────────────────────────┘  │
│            │                                   │                           │
│            │                                   │                           │
└────────────┼───────────────────────────────────┼───────────────────────────┘
             │                                   │
             │ Send Metrics                      │ Scrape :9464
             │ (OTLP)                            │
             │                                   ▼
┌────────────┴────────────┐         ┌────────────────────────────┐
│   Application Pods      │         │   Prometheus (Optional)    │
│                         │         │                            │
│   instrumented with:    │         │   - Scrapes OTel Gateway   │
│   - OTel SDK            │         │   - 15d retention          │
│   - Prometheus client   │         │   - Service discovery      │
│   - Custom exporters    │         │   - 50Gi storage           │
│                         │         │                            │
└─────────────────────────┘         └─────────────┬──────────────┘
                                                  │
                                                  │ Datasource
                                                  ▼
                                    ┌─────────────────────────────┐
                                    │   Grafana (Optional)        │
                                    │                             │
                                    │   - Pre-configured dashboards│
                                    │   - Prometheus datasource   │
                                    │   - 10Gi persistence        │
                                    │                             │
                                    └─────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                              Data Flow                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  1️⃣  User creates metric via UI → Backend API stores it (status=pending)    │
│                                                                             │
│  2️⃣  User approves metric → Backend updates status to 'active'              │
│                                                                             │
│  3️⃣  Syncer (every 30s) detects approved metrics → Updates ConfigMap        │
│                                                                             │
│  4️⃣  Syncer triggers OTel Gateway rolling restart → New config loaded       │
│                                                                             │
│  5️⃣  Application sends metric → OTel Agent → OTel Gateway                   │
│                                                                             │
│  6️⃣  Gateway checks whitelist:                                              │
│     ✅ Approved → Forward to Prometheus                                     │
│     ❌ Not approved → Drop + Log                                            │
│                                                                             │
│  7️⃣  Prometheus scrapes metrics from Gateway :9464                          │
│                                                                             │
│  8️⃣  Grafana queries Prometheus for visualization                           │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                          Security & RBAC                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ServiceAccount: platform-api                                               │
│  │                                                                           │
│  ├─ Role (custom-metrics namespace)                                         │
│  │  ├─ ConfigMaps: get, list, watch, update, patch                          │
│  │  └─ Deployments: get, list, patch, update                                │
│  │                                                                           │
│  └─ RoleBinding → platform-api ServiceAccount                               │
│                                                                             │
│  ServiceAccount: otel-collector                                             │
│  │                                                                           │
│  ├─ ClusterRole                                                             │
│  │  ├─ Nodes: get, list, watch (for agent discovery)                        │
│  │  └─ Services, Endpoints, Pods: get, list, watch                          │
│  │                                                                           │
│  └─ ClusterRoleBinding → otel-collector ServiceAccount                      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Key Features Illustrated

### 🔄 **Automatic Sync Loop**
```
Approve Metric → Syncer (30s) → ConfigMap Update → OTel Restart → Enforcement
```

### 💰 **Cost Calculation**
```
User Input (data_rate, dimensions) → Backend Calculator → Display in UI
```

### 🎯 **Whitelist Enforcement**
```
Metric → OTel Gateway → Check ConfigMap → Approved? → Prometheus
                                      └─ Not Approved? → Drop
```

### 🔐 **Security**
```
User → JWT Auth → Backend API → K8s RBAC → ConfigMap Update
```
