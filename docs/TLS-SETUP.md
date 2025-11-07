# OTel Gateway TLS Configuration (NodePort)

This guide explains how to expose the OTel Gateway as a NodePort service with TLS certificates for secure metric ingestion.

## Architecture

```
Application (with TLS) 
  → NodePort Service (30317 gRPC, 30318 HTTP)
  → OTel Gateway
  → Prometheus
  → Grafana
```

## Quick Start

### 1. Generate TLS Certificates

```bash
chmod +x scripts/generate-tls-certs.sh
./scripts/generate-tls-certs.sh
```

This creates:
- Self-signed certificate valid for 365 days
- Kubernetes secret `otel-gateway-tls` in `custom-metrics` namespace
- Certificates stored in `./tls-certs/` directory

### 2. Deploy

The Helm values are already configured for NodePort. Just deploy:

```bash
helm upgrade custom-metrics-infra ./helm -n custom-metrics
```

### 3. Get NodePort Details

```bash
kubectl get svc otel-collector-gateway -n custom-metrics
```

Expected output:
```
NAME                      TYPE       CLUSTER-IP      EXTERNAL-IP   PORT(S)                               AGE
otel-collector-gateway    NodePort   10.43.xxx.xxx   <none>        4317:30317/TCP,4318:30318/TCP,...     1m
```

### 4. Get Node IP

```bash
kubectl get nodes -o wide
```

Look for the `INTERNAL-IP` column.


## Using the TLS Endpoint

### Access URLs

- **Local testing (localhost):**
  - gRPC: `https://localhost:30317`
  - HTTP: `https://localhost:30318/v1/metrics`

- **External access (using node IP):**
  - gRPC: `https://<node-ip>:30317`
  - HTTP: `https://<node-ip>:30318/v1/metrics`

### Python Example (gRPC with TLS)

```python
from opentelemetry.exporter.otlp.proto.grpc.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader
import ssl

# For self-signed certs (dev/testing)
exporter = OTLPMetricExporter(
    endpoint="localhost:30317",
    insecure=True  # For self-signed certs
)

# For production with valid certs
# credentials = ssl.create_default_context()
# exporter = OTLPMetricExporter(
#     endpoint="<node-ip>:30317",
#     credentials=credentials
# )

reader = PeriodicExportingMetricReader(exporter, export_interval_millis=10000)
meter_provider = MeterProvider(metric_readers=[reader])

# Create and use meters
meter = meter_provider.get_meter("my-app")
counter = meter.create_counter("platform_cpu_usage")
counter.add(1)
```

### Python Example (HTTP with TLS)

```python
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader

# For self-signed certs (dev/testing)
exporter = OTLPMetricExporter(
    endpoint="https://localhost:30318/v1/metrics",
    # For self-signed certs:
    # Set SSL_CERT_FILE environment variable or use requests session
)

reader = PeriodicExportingMetricReader(exporter, export_interval_millis=10000)
meter_provider = MeterProvider(metric_readers=[reader])
```

### cURL Test

```bash
# Test connectivity (self-signed cert)
curl -k https://localhost:30318/v1/metrics

# Send a test metric (HTTP)
curl -k -X POST https://localhost:30318/v1/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "resourceMetrics": [{
      "resource": {},
      "scopeMetrics": [{
        "scope": {},
        "metrics": [{
          "name": "platform_cpu_usage",
          "unit": "1",
          "sum": {
            "dataPoints": [{
              "asDouble": 42.0,
              "timeUnixNano": "'$(date +%s)000000000'"
            }],
            "aggregationTemporality": 2,
            "isMonotonic": true
          }
        }]
      }]
    }]
  }'
```


## Troubleshooting

### 1. Check NodePort Service

```bash
kubectl get svc otel-collector-gateway -n custom-metrics
kubectl describe svc otel-collector-gateway -n custom-metrics
```

### 2. Check TLS Secret

```bash
kubectl get secret otel-gateway-tls -n custom-metrics
kubectl describe secret otel-gateway-tls -n custom-metrics
```

### 3. Test TLS Connection

```bash
# Test gRPC endpoint
openssl s_client -connect localhost:30317

# Test HTTP endpoint
curl -k -v https://localhost:30318/v1/metrics
```

### 4. Check OTel Gateway Logs

```bash
kubectl logs -n custom-metrics deployment/otel-collector-gateway --tail=50
```

### 5. Verify Port is Open

```bash
# On macOS/Linux
lsof -i :30317
lsof -i :30318

# Or use netstat
netstat -an | grep 30317
netstat -an | grep 30318
```

### 6. Test from Inside Cluster

```bash
# Create a test pod
kubectl run test-pod --rm -it --image=curlimages/curl -n custom-metrics -- sh

# Inside the pod:
curl -k https://otel-collector-gateway:4318/v1/metrics
```

## Configuration Reference

### Helm Values (helm/values.yaml)

```yaml
services:
  otelGateway:
    type: NodePort
    nodePorts:
      grpc: 30317  # OTLP gRPC on NodePort 30317
      http: 30318  # OTLP HTTP on NodePort 30318

tls:
  enabled: true
  secretName: otel-gateway-tls
```

### NodePort Range

Kubernetes NodePort range: **30000-32767**
- gRPC port: **30317** (4317 + 26000)
- HTTP port: **30318** (4318 + 26000)

## Security Best Practices

1. ✅ **Use TLS for all production traffic**
2. ✅ **Replace self-signed certs with CA-signed certs in production**
3. ✅ **Implement network policies** to restrict access to NodePort
4. ✅ **Use LoadBalancer or Ingress** for production (NodePort is mainly for testing/dev)
5. ✅ **Monitor certificate expiration** and rotate before expiry
6. ✅ **Enable authentication** (e.g., API keys, mTLS) for production

## Advanced: mTLS Configuration

For mutual TLS (client certificate authentication), you'll need to configure the OTel Gateway receiver:

1. Generate client certificates
2. Update OTel Gateway config to require client certs
3. Configure applications with client certificates

This provides additional security by verifying both server and client identities.

## Reference

- [OpenTelemetry Collector Configuration](https://opentelemetry.io/docs/collector/configuration/)
- [Kubernetes NodePort Service](https://kubernetes.io/docs/concepts/services-networking/service/#type-nodeport)
- [OTLP Specification](https://opentelemetry.io/docs/specs/otlp/)
