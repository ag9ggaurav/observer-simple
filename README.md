# 🌟 Gruve Observability Platform

> **Kubernetes-native observability with AI-guided onboarding, real-time cost controls, and a stunning admin UX.**

[![Kubernetes](https://img.shields.io/badge/Kubernetes-1.24+-326CE5?logo=kubernetes&logoColor=white)](https://kubernetes.io/)
[![Go](https://img.shields.io/badge/Go-1.21+-00ADD8?logo=go&logoColor=white)](https://golang.org/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://python.org/)
[![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Built for SREs and platform teams who want OTEL + Prometheus/Grafana + AI automation without the day-one chaos.**

### Jump to what you need
- [Launch the platform](#-launch-the-platform)
- [Fast start guide](#-fast-start-guide)
- [Platform at a glance](#-platform-at-a-glance)
- [Architecture](#-architecture)
- [Deployments & operations](#-deployments--operations)
- [Developer workflows](#-developer-workflows)
- [API & MCP shortcuts](#-api--mcp-shortcuts)
- [Docs & support](#-docs--support)

---

## 🚪 Launch the platform

> 🔒 **VPN required** — connect with Cisco AnyConnect → **New Jersey VPN** → verify with `ping 10.7.254.20`.

| Service | URL | Default Credentials | Notes |
|---------|-----|---------------------|-------|
| 🏠 Home Service | http://10.7.254.20:30080 | admin / admin | Auth, service catalog, system diagram |
| 📊 Smart Observe | http://10.7.254.20:30081 | Use JWT from Home | Metrics onboarding & cost control |
| 🤖 MCP Query | http://10.7.254.20:30082 | Use JWT from Home | MCP tools, PromQL, anomaly lab |
| 📈 Grafana | http://10.7.254.20:30083 | admin / admin | Pre-wired dashboards |
| 🗺️ System Diagram | http://10.7.254.20:30080/system-diagram | - | Interactive topology |

Need creds from home? Hit **Login → admin/admin** and copy the JWT from the UI or `/api/v1/auth/login`.

---

## ⚡ Fast start guide

```text
0. Connect VPN → New Jersey profile → wait for "Connected"
1. git clone https://github.com/ag9ggaurav/observer-simple.git && cd observer-simple
2. kubectl config set-context … (ensure cluster access)
3. cd platform-service-v2/k8s
4. kubectl apply -f namespace.yaml && kubectl apply -f .
5. kubectl wait --for=condition=ready pod -n platform-services --all --timeout=300s
6. Open the URLs above 🚀
```

### Helm one-liners

```bash
# Full stack (deploy fresh Prometheus + Grafana)
helm install custom-metrics ./helm \
  --namespace custom-metrics \
  --create-namespace \
  --set deployPrometheus=true \
  --set deployGrafana=true

# Use existing monitoring stack
helm install custom-metrics ./helm \
  --namespace custom-metrics \
  --create-namespace \
  --set deployPrometheus=false \
  --set deployGrafana=false \
  --set existingPrometheus.enabled=true \
  --set existingPrometheus.service.name=prometheus-server \
  --set existingPrometheus.service.namespace=monitoring \
  --set existingGrafana.enabled=true \
  --set existingGrafana.service.name=grafana \
  --set existingGrafana.service.namespace=monitoring
```

---

## 🧭 Platform at a glance

| Surface | Tech Stack | What you get |
|---------|------------|--------------|
| 🏠 **Home Service** (30080) | Go (Gin) + React | Secure login, team-aware service catalog, system diagram, Node health cards |
| 📊 **Smart Observe** (30081) | Go + React + PostgreSQL | Guided metric onboarding, live cardinality math, lifecycle approvals, monthly cost projections |
| 🤖 **MCP Query** (30082) | Python (FastAPI) + React | Native Anthropic MCP tools (`query_metrics`, `detect_anomalies`, etc.), PromQL workbench, alert builder |

### Why teams choose Gruve
- ✅ **MCP-native**: 5 ready-to-use tools exposed over JSON-RPC.
- ✅ **GPU aware**: NVIDIA DCGM integration and OTEL-based GPU scrapers.
- ✅ **Budget friendly**: Built-in cost estimator → data rate × cardinality modeling.
- ✅ **Conditional infra**: Bring your own Prometheus/Grafana *or* let the chart spin fresh ones.

---

## 🗺️ Architecture

```
Browser ─▶ Home Service (React + Go) ─▶ Platform API (Go)
                               │
                               ├──▶ Smart Observe (Go + React + Postgres)
                               └──▶ MCP Query (FastAPI + React)

K8s Nodes ─▶ OTEL Agent (DaemonSet) ─▶ OTEL Gateway ─▶ Prometheus ─▶ Grafana
                                   └──▶ NVIDIA DCGM exporter
```

Key components live in `helm/` (collectors, Prometheus, Grafana, API/UI deployments, HPAs) and `platform-service-v2/` (service source + manifests + Docker Compose).

---

## ✨ Feature highlights

### Metrics lifecycle superpowers
- Guided onboarding wizard with naming guardrails (`custom_*`, `application_*`, `business_*`, `platform_*`).
- Cardinality estimator + ingestion/storage/query cost breakdown.
- Status-aware catalog (Active / Pending / Deprecated) with quick actions.

### AI + automation
- Isolation Forest, Prophet, and Z-Score anomaly packs.
- Alert templates + MCP `create_alert`, `list_alerts`, `check_alert` helpers.
- PromQL co-pilot via MCP `query_metrics` tool.

### Ops-grade experience
- JWT auth with refresh/logout flows.
- Pre-configured Grafana dashboards pointed at deployed Prometheus.
- RBAC’d Kubernetes manifests, HPAs, and sane requests/limits out of the box.

---

## 🛠 Deployments & operations

| Action | Command / Script | Notes |
|--------|------------------|-------|
| Rebuild every service image & restart pods | `./scripts/deployment/rebuild-all-services.sh` | Builds, loads to containerd, rolls workloads |
| Clean up old containers & restart | `./scripts/maintenance/cleanup-and-restart.sh` | Perfect after dev experiments |
| Smoke test cluster endpoints | `./scripts/testing/test-services.sh` | Calls health + functional endpoints |
| Scale API replicas | `kubectl scale deployment/home-service -n platform-services --replicas=3` | HPAs already defined for steady state |

### Troubleshooting cheat codes
- **Pods won’t start** → `kubectl describe pod …` and check for `ImagePullBackOff`. Re-run rebuild script.
- **NodePorts unreachable** → Ensure VPN + `kubectl get svc -n platform-services | grep NodePort`.
- **Need logs fast** → `kubectl logs -l app=platform-api -n platform-services --tail=100`.

---

## 👩‍💻 Developer workflows

```bash
# Backend (Go)
cd platform-service-v2/svcs/home-service/backend
go mod download
go run .

# Frontend (React)
cd platform-service-v2/svcs/home-service/frontend
npm install
npm start

# Docker Compose bundle
cd platform-service-v2
docker-compose up --build
```

Local URLs mirror prod NodePorts: `http://localhost:30080` (Home), `30081` (Smart Observe), `30082` (MCP Query).

---

## 🧪 API & MCP shortcuts

```bash
# Login
curl -X POST http://10.7.254.20:30080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'

# Use the JWT to list metrics
curl -X GET http://10.7.254.20:30081/api/v1/metrics \
  -H "Authorization: Bearer <token>"

# Kick off MCP PromQL query
curl -X POST http://10.7.254.20:30082/api/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{
        "jsonrpc":"2.0",
        "method":"tools/call",
        "params":{
          "name":"query_metrics",
          "arguments":{"query":"up","time_range":"1h"}
        },
        "id":1
      }'
```

Cost formula (used by the UI):

$$\text{Monthly Cost} = \left( \frac{\text{Data Rate} \times 2{,}592{,}000}{1{,}000{,}000} \right) \times 0.10 \times \text{Cardinality Multiplier}$$

Cardinality multipliers: `<100 → 1.0x`, `100-1k → 1.5x`, `1k-10k → 2.5x`, `>10k → 4.0x`.

---

## 📂 Repository tour

```
observe-simple/
├── README.md
├── helm/                       # Infrastructure Helm chart
│   └── templates/              # OTEL agents, gateway, Prometheus, Grafana, API/UI, HPAs
├── platform-service-v2/
│   ├── svcs/                   # home-service, smart-observe-service, mcp-query-service
│   ├── k8s/                    # Raw manifests for each service
│   └── docker-compose.yml      # Local stack
├── scripts/                    # deployment / maintenance / testing / development helpers
└── docs/                       # Deep-dive deployment & configuration guides
```

---

## 📚 Docs & support

- Deployment guide → `docs/deployment.md`
- Configuration reference → `docs/configuration.md`
- Examples & walkthroughs → `docs/examples.md`
- Issues / feature requests → [GitHub Issues](https://github.com/ag9ggaurav/observer-simple/issues)

**Built with ❤️ by the Gruve Team — happy observing!**
