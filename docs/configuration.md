# Configuration Guide

This guide explains all configuration options for the Custom Metrics Infrastructure.

## 📝 Overview

The infrastructure can be configured through:
1. **Helm values.yaml** - Primary configuration method
2. **ConfigMaps** - Runtime configuration for OTel collectors
3. **Environment variables** - Application-specific settings

---

## 🎛️ Helm Values Configuration

### Complete values.yaml Reference

```yaml
# Namespace where all resources will be deployed
namespace: custom-metrics

# OpenTelemetry Collector Agent Configuration (DaemonSet)
otelAgent:
  # Container image for the agent
  image: otel/opentelemetry-collector-contrib:0.88.0
  
  # Resource limits and requests
  resources:
    limits:
      cpu: 200m        # Maximum CPU
      memory: 512Mi    # Maximum memory
    requests:
      cpu: 100m        # Requested CPU
      memory: 256Mi    # Requested memory

# OpenTelemetry Collector Gateway Configuration (Deployment)
otelGateway:
  # Container image for the gateway
  image: otel/opentelemetry-collector-contrib:0.88.0
  
  # Number of replicas
  replicas: 2
  
  # Resource limits and requests
  resources:
    limits:
      cpu: 500m
      memory: 1Gi
    requests:
      cpu: 250m
      memory: 512Mi

# Platform API Configuration
platformApi:
  # Container image
  image: platform-api:latest
  
  # Number of replicas
  replicas: 2
  
  # Application ports
  port: 8080
  metricsPort: 9090
  
  # Resource limits and requests
  resources:
    limits:
      cpu: 300m
      memory: 512Mi
    requests:
      cpu: 150m
      memory: 256Mi

# Grafana Configuration
grafana:
  # Container image
  image: grafana/grafana:10.1.0
  
  # Resource limits and requests
  resources:
    limits:
      cpu: 200m
      memory: 512Mi
    requests:
      cpu: 100m
      memory: 256Mi
  
  # Admin password (use Kubernetes Secret in production)
  adminPassword: admin123
  
  # Plugins to install
  plugins: "grafana-piechart-panel"

# Horizontal Pod Autoscaler Configuration
hpa:
  otelGateway:
    enabled: true
    minReplicas: 2
    maxReplicas: 10
    targetCPUUtilizationPercentage: 70
    targetMemoryUtilizationPercentage: 80
  
  platformApi:
    enabled: true
    minReplicas: 2
    maxReplicas: 8
    targetCPUUtilizationPercentage: 70

# Metric Filter Rules
filterRules:
  # Patterns to include (regex)
  include_patterns:
    - "^custom_.*"
    - "^application_.*"
    - "^business_.*"
    - "^platform_.*"
  
  # Patterns to exclude (regex)
  exclude_patterns:
    - ".*_debug$"
    - ".*_test$"
    - "temporary_.*"
  
  # Metric transformations
  metric_transformations:
    - pattern: "^custom_(.*)$"
      replacement: "platform_custom_$1"
    - pattern: "^app_(.*)$"
      replacement: "application_$1"

# Service Configuration
services:
  grafana:
    type: LoadBalancer    # Use LoadBalancer, NodePort, or ClusterIP
  otelAgent:
    type: ClusterIP
  otelGateway:
    type: ClusterIP
  platformApi:
    type: ClusterIP
```

---

## 🔧 ConfigMap Configurations

### OTel Agent Configuration

Located in: `helm/templates/configmap-agent.yaml`

**Key sections:**

#### Receivers
```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318
```

#### Processors
```yaml
processors:
  batch:
    timeout: 1s              # Time to wait before sending batch
    send_batch_size: 1024    # Number of items per batch
  
  memory_limiter:
    limit_mib: 512           # Memory limit in MiB
```

#### Exporters
```yaml
exporters:
  otlp:
    endpoint: otel-collector-gateway:4317
    tls:
      insecure: true         # Use insecure connection (set false in production)
```

### OTel Gateway Configuration

Located in: `helm/templates/configmap-gateway.yaml`

#### Additional Processors

**Filter Processor:**
```yaml
filter:
  metrics:
    include:
      match_type: regexp
      metric_names:
        - "custom_.*"
        - "application_.*"
    exclude:
      match_type: strict
      metric_names:
        - "custom_debug_metric"
```

**Metric Transform Processor:**
```yaml
metricstransform:
  transforms:
    - include: "^custom_(.*)$"
      match_type: regexp
      action: update
      new_name: "platform_custom_$1"
```

#### Prometheus Exporter
```yaml
prometheus:
  endpoint: "0.0.0.0:9464"
  namespace: "custom_metrics"
  const_labels:
    platform: "custom-metrics-infra"
```

---

## 🎯 Filter Rules Configuration

### Include Patterns

Define which metrics to accept:

```yaml
include_patterns:
  - "^custom_.*"          # All metrics starting with "custom_"
  - "^application_.*"     # All metrics starting with "application_"
  - "^business_.*"        # All metrics starting with "business_"
  - "^platform_.*"        # All metrics starting with "platform_"
```

### Exclude Patterns

Define which metrics to reject:

```yaml
exclude_patterns:
  - ".*_debug$"           # All metrics ending with "_debug"
  - ".*_test$"            # All metrics ending with "_test"
  - "temporary_.*"        # All metrics starting with "temporary_"
```

### Metric Transformations

Rename metrics during processing:

```yaml
metric_transformations:
  - pattern: "^custom_(.*)$"
    replacement: "platform_custom_$1"
  # Example: custom_api_requests -> platform_custom_api_requests
  
  - pattern: "^app_(.*)$"
    replacement: "application_$1"
  # Example: app_login_count -> application_login_count
```

---

## 🔐 Security Configuration

### Grafana Password

**Development:**
```yaml
grafana:
  adminPassword: admin123
```

**Production (using Kubernetes Secret):**

1. Create secret:
```bash
kubectl create secret generic grafana-admin \
  --from-literal=password='YourSecurePassword' \
  -n custom-metrics
```

2. Update deployment template to use secret:
```yaml
env:
- name: GF_SECURITY_ADMIN_PASSWORD
  valueFrom:
    secretKeyRef:
      name: grafana-admin
      key: password
```

### TLS Configuration

For production, enable TLS on OTLP endpoints:

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        tls:
          cert_file: /etc/certs/tls.crt
          key_file: /etc/certs/tls.key
```

---

## 📊 Resource Configuration

### Sizing Guidelines

**Development/Testing:**
```yaml
otelAgent:
  resources:
    limits:
      cpu: 200m
      memory: 512Mi
    requests:
      cpu: 100m
      memory: 256Mi

otelGateway:
  resources:
    limits:
      cpu: 500m
      memory: 1Gi
    requests:
      cpu: 250m
      memory: 512Mi
```

**Production (High Traffic):**
```yaml
otelAgent:
  resources:
    limits:
      cpu: 500m
      memory: 1Gi
    requests:
      cpu: 250m
      memory: 512Mi

otelGateway:
  resources:
    limits:
      cpu: 2000m
      memory: 4Gi
    requests:
      cpu: 1000m
      memory: 2Gi
```

### Auto-Scaling Configuration

**Conservative (Stable workloads):**
```yaml
hpa:
  otelGateway:
    minReplicas: 2
    maxReplicas: 5
    targetCPUUtilizationPercentage: 80
```

**Aggressive (Variable workloads):**
```yaml
hpa:
  otelGateway:
    minReplicas: 3
    maxReplicas: 15
    targetCPUUtilizationPercentage: 60
    targetMemoryUtilizationPercentage: 70
```

---

## 🌐 Service Configuration

### Service Types

**ClusterIP** (Default, internal only):
```yaml
services:
  otelGateway:
    type: ClusterIP
```

**NodePort** (External access via node IP):
```yaml
services:
  grafana:
    type: NodePort
```

**LoadBalancer** (Cloud provider load balancer):
```yaml
services:
  grafana:
    type: LoadBalancer
```

---

## 🔄 Configuration Updates

### Update Helm Values

1. Edit `helm/values.yaml`
2. Apply changes:
```bash
helm upgrade custom-metrics-infra ./helm -n custom-metrics
```

### Update ConfigMaps Directly

```bash
kubectl edit configmap <configmap-name> -n custom-metrics
```

Restart affected pods:
```bash
kubectl rollout restart deployment/<deployment-name> -n custom-metrics
kubectl rollout restart daemonset/<daemonset-name> -n custom-metrics
```

### Use Custom Values File

```bash
helm upgrade custom-metrics-infra ./helm \
  -n custom-metrics \
  -f custom-values.yaml
```

---

## 📋 Configuration Examples

### Example 1: High Availability Setup

```yaml
otelGateway:
  replicas: 5

hpa:
  otelGateway:
    enabled: true
    minReplicas: 5
    maxReplicas: 20

platformApi:
  replicas: 3

hpa:
  platformApi:
    enabled: true
    minReplicas: 3
    maxReplicas: 12
```

### Example 2: Resource-Constrained Environment

```yaml
otelAgent:
  resources:
    limits:
      cpu: 100m
      memory: 256Mi
    requests:
      cpu: 50m
      memory: 128Mi

otelGateway:
  replicas: 1
  resources:
    limits:
      cpu: 250m
      memory: 512Mi

hpa:
  otelGateway:
    enabled: false
  platformApi:
    enabled: false
```

### Example 3: Development Environment

```yaml
namespace: dev-metrics

otelGateway:
  replicas: 1

platformApi:
  replicas: 1

grafana:
  adminPassword: dev123

hpa:
  otelGateway:
    enabled: false
  platformApi:
    enabled: false

services:
  grafana:
    type: NodePort
```

---

## 🧪 Testing Configuration Changes

Before applying to production:

1. **Validate Helm chart:**
```bash
helm lint ./helm
```

2. **Dry run:**
```bash
helm upgrade custom-metrics-infra ./helm \
  -n custom-metrics \
  --dry-run --debug
```

3. **Apply to test environment first**

4. **Monitor after deployment:**
```bash
kubectl get pods -n custom-metrics -w
kubectl logs -n custom-metrics -l app=otel-collector-gateway --tail=100
```

---

## 📞 Additional Resources

- [OpenTelemetry Collector Configuration](https://opentelemetry.io/docs/collector/configuration/)
- [Prometheus Exporter Configuration](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/prometheusexporter)
- [Grafana Configuration](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/)

---

**Document Version**: 1.0  
**Last Updated**: October 2025
