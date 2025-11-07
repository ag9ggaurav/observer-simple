# OTel Gateway with Authentication - Architecture

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT APPLICATION                          │
│                                                                 │
│  1. Generate metrics (platform_cpu_usage, etc.)                │
│  2. Read API key from environment: OTEL_API_KEY                │
│  3. Add to HTTP header: Authorization: Bearer <api-key>        │
│                                                                 │
│     Language Support:                                           │
│     • Python: OTLPMetricExporter(headers={...})                │
│     • Go: otlpmetrichttp.WithHeaders(...)                      │
│     • Node.js: headers: {...}                                  │
│     • Java: .addHeader("Authorization", ...)                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
                    HTTPS with Bearer Token
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│               KUBERNETES NodePort SERVICE                       │
│                                                                 │
│  Service: otel-collector-gateway                               │
│  Type: NodePort                                                │
│  Ports:                                                        │
│    • 4317:30317 (gRPC)                                         │
│    • 4318:30318 (HTTP)                                         │
│                                                                 │
│  Access:                                                       │
│    • https://localhost:30318/v1/metrics (local)               │
│    • https://<node-ip>:30318/v1/metrics (external)            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│              OTEL COLLECTOR GATEWAY POD                         │
│                                                                 │
│  ┌───────────────────────────────────────────────────────┐    │
│  │ 1. RECEIVER (OTLP HTTP/gRPC)                          │    │
│  │    • Receives metric with Authorization header        │    │
│  │    • TLS termination                                  │    │
│  └───────────────────────────────────────────────────────┘    │
│                         ↓                                      │
│  ┌───────────────────────────────────────────────────────┐    │
│  │ 2. AUTHENTICATION (bearertokenauth extension)         │    │
│  │                                                        │    │
│  │    Extract: Authorization header                      │    │
│  │    Expected: Bearer <token>                           │    │
│  │    Validate: token == ${OTEL_API_KEY}                 │    │
│  │              ↓                                         │    │
│  │         ┌─────────┐                                   │    │
│  │         │ Valid?  │                                   │    │
│  │         └─────────┘                                   │    │
│  │          ↙      ↘                                     │    │
│  │       YES        NO                                   │    │
│  │        ↓          ↓                                   │    │
│  │    Continue   Return 401                              │    │
│  │                Unauthorized                           │    │
│  │                                                        │    │
│  │    Environment Variable:                              │    │
│  │      OTEL_API_KEY (from Kubernetes Secret)           │    │
│  └───────────────────────────────────────────────────────┘    │
│                         ↓                                      │
│  ┌───────────────────────────────────────────────────────┐    │
│  │ 3. PROCESSORS                                         │    │
│  │    a) memory_limiter - Prevent OOM                    │    │
│  │    b) filter - Only approved metrics                  │    │
│  │       • platform_cpu_usage ✅                         │    │
│  │       • platform_gpu_usage ✅                         │    │
│  │       • platform_npu_usage ❌                         │    │
│  │    c) batch - Group metrics for efficiency           │    │
│  └───────────────────────────────────────────────────────┘    │
│                         ↓                                      │
│  ┌───────────────────────────────────────────────────────┐    │
│  │ 4. EXPORTERS                                          │    │
│  │    • Prometheus (port 9464)                           │    │
│  │    • Logging (debug)                                  │    │
│  └───────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      PROMETHEUS                                 │
│                                                                 │
│  • Scrapes metrics from Gateway:9464 every 15s                 │
│  • Stores time-series data                                     │
│  • Provides PromQL query interface                             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                        GRAFANA                                  │
│                                                                 │
│  • Queries Prometheus                                          │
│  • Visualizes metrics in dashboards                            │
│  • Accessible: http://localhost:31468                          │
└─────────────────────────────────────────────────────────────────┘
```

## API Key Storage and Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                  API KEY GENERATION                             │
│                                                                 │
│  Script: ./scripts/generate-api-keys.sh                        │
│                                                                 │
│  Generates:                                                     │
│    • platform-api: <32-byte-hex>                               │
│    • service-a:    <32-byte-hex>                               │
│    • service-b:    <32-byte-hex>                               │
│    • admin:        <32-byte-hex>                               │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│              KUBERNETES SECRET: otel-api-keys                   │
│                                                                 │
│  namespace: custom-metrics                                      │
│  type: Opaque                                                   │
│  data:                                                          │
│    platform-api: <base64-encoded-key>                          │
│    service-a:    <base64-encoded-key>                          │
│    service-b:    <base64-encoded-key>                          │
│    admin:        <base64-encoded-key>                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│         OTEL GATEWAY DEPLOYMENT (Environment Injection)         │
│                                                                 │
│  env:                                                           │
│  - name: OTEL_API_KEY                                          │
│    valueFrom:                                                   │
│      secretKeyRef:                                             │
│        name: otel-api-keys                                     │
│        key: platform-api  ← Uses this key for validation      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│           OTEL GATEWAY CONFIG (bearertokenauth)                 │
│                                                                 │
│  extensions:                                                    │
│    bearertokenauth:                                            │
│      scheme: "Bearer"                                          │
│      bearer_token: "${OTEL_API_KEY}"  ← References env var    │
│                                                                 │
│  receivers:                                                     │
│    otlp:                                                        │
│      protocols:                                                │
│        http:                                                    │
│          auth:                                                  │
│            authenticator: bearertokenauth  ← Validates here   │
└─────────────────────────────────────────────────────────────────┘
```

## Authentication Validation Flow

```
HTTP Request arrives at Gateway
        ↓
┌──────────────────────┐
│ Extract Headers      │
│ Authorization: ?     │
└──────────────────────┘
        ↓
   ┌─────────┐
   │ Present? │
   └─────────┘
    ↙      ↘
  NO        YES
   ↓         ↓
Return    ┌──────────────────┐
  401     │ Extract Token    │
          │ Bearer <token>   │
          └──────────────────┘
                 ↓
          ┌──────────────────┐
          │ Compare:         │
          │ token ==         │
          │ ${OTEL_API_KEY}? │
          └──────────────────┘
              ↙      ↘
           NO          YES
            ↓           ↓
        Return      ┌──────────────┐
          401       │ Process      │
                    │ Metric       │
                    └──────────────┘
                         ↓
                    ┌──────────────┐
                    │ Apply        │
                    │ Filters      │
                    └──────────────┘
                         ↓
                    ┌──────────────┐
                    │ Export to    │
                    │ Prometheus   │
                    └──────────────┘
```

## Configuration Files

```
observe-simple-helm/
│
├── scripts/
│   ├── generate-api-keys.sh          ← Generate API keys
│   ├── generate-tls-certs.sh         ← Generate TLS certs
│   └── setup-otel-gateway.sh         ← Complete setup
│
├── api-keys/                          ← Git-ignored
│   ├── keys.txt                       ← All API keys (reference)
│   └── .env                           ← OTEL_API_KEY for testing
│
├── tls-certs/                         ← Git-ignored
│   ├── tls.key                        ← Private key
│   ├── tls.crt                        ← Certificate
│   └── san.cnf                        ← SAN configuration
│
├── helm/
│   ├── values.yaml
│   │   └── authentication:
│   │       ├── enabled: true/false
│   │       ├── type: bearertoken
│   │       ├── secretName: otel-api-keys
│   │       └── secretKey: platform-api
│   │
│   └── templates/
│       ├── configmap-gateway.yaml     ← bearertokenauth config
│       ├── otel-gateway-deployment.yaml ← OTEL_API_KEY env var
│       └── services.yaml              ← NodePort config
│
├── test-metric-authenticated.py      ← Test with auth
└── test-metric-http.py               ← Test without auth
```

## Security Comparison

### Without Authentication (Default)
```
Client → Gateway → Prometheus → Grafana
   ↑
   Anyone can send metrics (UNSAFE for production)
```

### With API Key Authentication
```
Client + API Key → Gateway (validates) → Prometheus → Grafana
   ↑
   Only authorized clients with valid API key
```

### With mTLS (Maximum Security)
```
Client + Client Cert → Gateway (validates cert) → Prometheus → Grafana
   ↑
   Cryptographically verified identity
   No shared secrets
   Certificate revocation possible
```

## Quick Commands Summary

```bash
# Setup
./scripts/setup-otel-gateway.sh           # Complete setup with prompts

# Authentication Enabled
source ./api-keys/.env                     # Load API key
python3 test-metric-authenticated.py      # Send metrics with auth

# Check if working
kubectl logs -n custom-metrics deployment/otel-collector-gateway | grep auth

# Disable authentication
helm upgrade custom-metrics-infra ./helm -n custom-metrics \
  --set authentication.enabled=false
```
