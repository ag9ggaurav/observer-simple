# ConfigMap Syncer - Dynamic Metric Whitelisting

## Overview

The Platform API includes a **background syncer** that automatically synchronizes approved metrics from the database to the OpenTelemetry Gateway's ConfigMap. This enables **dynamic metric whitelisting** without manual configuration changes.

## How It Works

```
Platform API (Backend)
  ↓
  Background Goroutine (Cron)
  ↓
  Every 30 seconds (configurable)
  ↓
  Query: Get all metrics with status='active'
  ↓
  Generate filter-rules.yaml
  ↓
  Update ConfigMap: otel-gateway-filter-rules
  ↓
  Trigger: Rolling restart of OTel Gateway
  ↓
  OTel Gateway picks up new whitelist
  ↓
  Only approved metrics are forwarded to Prometheus
```

## Architecture

### Components

1. **ConfigMapSyncer** (`syncer.go`)
   - Background service running in the Platform API pod
   - Uses Kubernetes client-go to interact with K8s API
   - Syncs every 30 seconds (configurable via `SYNC_INTERVAL` env var)

2. **RBAC Permissions**
   - ServiceAccount: `platform-api`
   - Role permissions:
     - ConfigMaps: `get`, `list`, `watch`, `update`, `patch`
     - Deployments: `get`, `list`, `patch` (for rolling restarts)

3. **OTel Gateway Filter Processor**
   - Reads whitelist from ConfigMap
   - Drops metrics not in the approved list
   - Enforces cardinality limits

## Features

### ✅ Automatic Sync
- Runs in background goroutine
- No manual intervention required
- Metrics are approved → ConfigMap updated → OTel enforces whitelist

### ✅ Whitelist Enforcement
When a metric status changes to `active`:
1. Backend adds it to the approved metrics list
2. Syncer updates the ConfigMap with the metric name, type, team, service
3. OTel Gateway restarts and loads new configuration
4. Only whitelisted metrics pass through to Prometheus

When a metric is deprecated or deleted:
1. Removed from approved list
2. ConfigMap updated
3. OTel Gateway blocks the metric

### ✅ Safety Features
- **Cardinality Limits**: Drops metrics exceeding 50,000 cardinality
- **Internal Metrics**: Always allows `otelcol_*` metrics
- **Graceful Shutdown**: Properly handles pod termination
- **Error Handling**: Continues on sync failures, logs errors

## Configuration

### Environment Variables

Set in `platform-api-deployment.yaml`:

```yaml
env:
  - name: K8S_NAMESPACE
    valueFrom:
      fieldRef:
        fieldPath: metadata.namespace
  
  - name: FILTER_CONFIGMAP_NAME
    value: "otel-gateway-filter-rules"
  
  - name: SYNC_INTERVAL
    value: "30s"  # Options: 10s, 30s, 1m, 5m
```

### ConfigMap Structure

The syncer generates a ConfigMap like this:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: otel-gateway-filter-rules
  namespace: custom-metrics
data:
  filter-rules.yaml: |
    # Auto-generated at 2025-10-28T10:30:00Z
    # Total approved metrics: 5
    
    whitelist:
      - name: "custom_api_requests_total"
        type: "counter"
        team: "team-1"
        service: "service-1"
        dimensions:
          endpoint: "/api/v1/users"
          method: "GET"
      
      - name: "application_db_connections"
        type: "gauge"
        team: "team-2"
        service: "service-2"
    
    rules:
      - action: drop
        match_type: strict
        metric_names_not_in_whitelist: true
      
      - action: drop
        match_type: regexp
        metric_name: ".*"
        conditions:
          - type: cardinality
            threshold: 50000
      
      - action: include
        match_type: regexp
        metric_name: "^otelcol_.*"
```

## RBAC Setup

### ServiceAccount
```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: platform-api
  namespace: custom-metrics
```

### Role
```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: platform-api
  namespace: custom-metrics
rules:
- apiGroups: [""]
  resources: ["configmaps"]
  verbs: ["get", "list", "watch", "update", "patch"]
  resourceNames: ["otel-gateway-filter-rules"]
- apiGroups: ["apps"]
  resources: ["deployments"]
  verbs: ["get", "list", "patch", "update"]
  resourceNames: ["otel-collector-gateway"]
```

### RoleBinding
```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: platform-api
  namespace: custom-metrics
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: platform-api
subjects:
- kind: ServiceAccount
  name: platform-api
  namespace: custom-metrics
```

## Usage Flow

### 1. Admin Onboards Metric via UI

```
User → Frontend (MetricsOnboarding.js)
  → POST /api/v1/metrics
    → Backend creates metric with status='pending'
```

### 2. Admin Approves Metric

```
User → Frontend (MetricsList.js)
  → Click badge to change status to 'active'
    → PUT /api/v1/metrics/:id {status: 'active'}
      → Backend updates metric status
```

### 3. Syncer Picks Up Change

```
Background Goroutine (every 30s)
  → Query: SELECT * FROM metrics WHERE status='active'
    → Generate whitelist YAML
      → Update ConfigMap
        → Trigger OTel Gateway restart
          → OTel loads new configuration
```

### 4. OTel Enforces Whitelist

```
Application sends metric → OTel Agent → OTel Gateway
  → Filter Processor checks whitelist
    → If metric in whitelist: Forward to Prometheus
    → If metric NOT in whitelist: Drop with log message
```

## Monitoring

### Check Sync Status

```bash
# View platform-api logs
kubectl logs -n custom-metrics -l app=platform-api -f

# Look for sync messages
# Successfully synced 5 approved metrics to ConfigMap
# Triggered rolling restart of otel-collector-gateway deployment
```

### Verify ConfigMap

```bash
# View current whitelist
kubectl get configmap -n custom-metrics otel-gateway-filter-rules -o yaml

# Check last sync timestamp
kubectl get configmap -n custom-metrics otel-gateway-filter-rules \
  -o jsonpath='{.data.filter-rules\.yaml}' | grep "Generated at"
```

### Check OTel Gateway

```bash
# Verify gateway picked up new config
kubectl logs -n custom-metrics -l app=otel-collector-gateway | grep filter

# Check dropped metrics
kubectl logs -n custom-metrics -l app=otel-collector-gateway | grep "not in approved whitelist"
```

## Troubleshooting

### Syncer Not Running

**Problem**: No sync messages in logs

**Solutions**:
```bash
# Check if syncer initialized
kubectl logs -n custom-metrics -l app=platform-api | grep "ConfigMap syncer"

# Expected output:
# ConfigMap syncer started (interval: 30s)

# Check RBAC permissions
kubectl auth can-i update configmaps --as=system:serviceaccount:custom-metrics:platform-api -n custom-metrics

# Should return: yes
```

### ConfigMap Not Updating

**Problem**: Approved metrics not appearing in ConfigMap

**Solutions**:
```bash
# Check syncer errors
kubectl logs -n custom-metrics -l app=platform-api | grep "Sync failed"

# Verify platform-api has correct ServiceAccount
kubectl get pod -n custom-metrics -l app=platform-api -o yaml | grep serviceAccountName

# Should show: serviceAccountName: platform-api
```

### OTel Not Enforcing Whitelist

**Problem**: Metrics passing through despite not being approved

**Solutions**:
```bash
# Check OTel config loaded
kubectl exec -n custom-metrics deployment/otel-collector-gateway -- cat /etc/otel/config.yaml

# Verify filter processor is in pipeline
# Should see: processors: [memory_limiter, filter/whitelist, ...]

# Force restart OTel Gateway
kubectl rollout restart deployment/otel-collector-gateway -n custom-metrics
```

### High Sync Frequency Issues

**Problem**: Too many restarts of OTel Gateway

**Solutions**:
```bash
# Increase sync interval
kubectl set env deployment/platform-api -n custom-metrics SYNC_INTERVAL=5m

# Or edit deployment
kubectl edit deployment platform-api -n custom-metrics
# Change: SYNC_INTERVAL from "30s" to "5m"
```

## Performance Considerations

### Sync Interval

- **30 seconds** (default): Good for active development
- **1 minute**: Balanced for production
- **5 minutes**: Low-traffic environments

### Restart Impact

- **Rolling Restart**: Zero downtime
- **New Pods**: Pick up config from ConfigMap
- **In-Flight Metrics**: Buffered and retried

### Resource Usage

- **CPU**: < 10m during sync
- **Memory**: < 50Mi for syncer
- **Network**: Minimal (K8s API calls only)

## Best Practices

1. **Approve in Batches**: Approve multiple metrics at once to reduce restarts
2. **Monitor Logs**: Watch for sync failures and permission errors
3. **Use Status Badges**: UI provides visual feedback on metric approval status
4. **Test in Dev First**: Validate metric whitelisting in dev namespace before production
5. **Cost Awareness**: Review cost estimates before approving high-cardinality metrics

## Development Mode

For local development without Kubernetes:

```bash
# Syncer will gracefully fail
# Warning: Failed to initialize ConfigMap syncer: unable to load in-cluster configuration
# Continuing without automatic sync (development mode)

# Manual testing:
# 1. Start backend: go run .
# 2. Create metrics via API
# 3. ConfigMap sync will be skipped
# 4. Perfect for local Docker Compose development
```

## Future Enhancements

- [ ] Batch updates to reduce restarts
- [ ] Webhook notifications on sync failures
- [ ] Metric usage analytics in ConfigMap
- [ ] A/B testing for new metrics
- [ ] Automatic rollback on errors

---

**Next Steps**: Deploy the Helm chart and watch the syncer automatically manage your metric whitelist! 🚀
