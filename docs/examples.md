# Quick Start Examples

This guide provides practical examples for sending metrics to the Custom Metrics Infrastructure.

## 📊 Sending Metrics

### Python Example

#### 1. Install Dependencies

```bash
pip install opentelemetry-api opentelemetry-sdk opentelemetry-exporter-otlp
```

#### 2. Send Counter Metric

```python
from opentelemetry import metrics
from opentelemetry.exporter.otlp.proto.grpc.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader
from opentelemetry.sdk.resources import Resource

# Configure resource attributes
resource = Resource.create({
    "service.name": "my-python-app",
    "service.version": "1.0.0",
    "deployment.environment": "production"
})

# Configure OTLP exporter
exporter = OTLPMetricExporter(
    endpoint="otel-collector-agent:4317",
    insecure=True
)

# Create metric reader
reader = PeriodicExportingMetricReader(
    exporter,
    export_interval_millis=5000  # Export every 5 seconds
)

# Create meter provider
provider = MeterProvider(
    resource=resource,
    metric_readers=[reader]
)

# Set global meter provider
metrics.set_meter_provider(provider)

# Get meter
meter = provider.get_meter("my-application")

# Create counter
request_counter = meter.create_counter(
    name="custom_api_requests_total",
    description="Total API requests",
    unit="1"
)

# Create histogram
request_duration = meter.create_histogram(
    name="custom_api_request_duration_seconds",
    description="API request duration",
    unit="s"
)

# Create gauge (via observable gauge)
def get_memory_usage():
    import psutil
    return psutil.virtual_memory().percent

memory_gauge = meter.create_observable_gauge(
    name="application_memory_usage_percent",
    callbacks=[lambda options: [(get_memory_usage(), {})]]
)

# Increment counter
request_counter.add(1, {"endpoint": "/api/users", "method": "GET"})

# Record duration
import time
start = time.time()
# ... do some work ...
duration = time.time() - start
request_duration.record(duration, {"endpoint": "/api/users", "method": "GET"})

print("Metrics sent successfully!")
```

---

### Go Example

#### 1. Install Dependencies

```bash
go get go.opentelemetry.io/otel
go get go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc
go get go.opentelemetry.io/otel/sdk/metric
```

#### 2. Send Metrics

```go
package main

import (
    "context"
    "log"
    "time"

    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc"
    "go.opentelemetry.io/otel/metric"
    sdkmetric "go.opentelemetry.io/otel/sdk/metric"
    "go.opentelemetry.io/otel/sdk/resource"
    semconv "go.opentelemetry.io/otel/semconv/v1.17.0"
    "google.golang.org/grpc"
    "google.golang.org/grpc/credentials/insecure"
)

func main() {
    ctx := context.Background()

    // Create resource
    res, err := resource.New(ctx,
        resource.WithAttributes(
            semconv.ServiceName("my-go-app"),
            semconv.ServiceVersion("1.0.0"),
        ),
    )
    if err != nil {
        log.Fatal(err)
    }

    // Create OTLP exporter
    exporter, err := otlpmetricgrpc.New(ctx,
        otlpmetricgrpc.WithEndpoint("otel-collector-agent:4317"),
        otlpmetricgrpc.WithTLSCredentials(insecure.NewCredentials()),
        otlpmetricgrpc.WithDialOption(grpc.WithBlock()),
    )
    if err != nil {
        log.Fatal(err)
    }

    // Create meter provider
    meterProvider := sdkmetric.NewMeterProvider(
        sdkmetric.WithResource(res),
        sdkmetric.WithReader(
            sdkmetric.NewPeriodicReader(exporter,
                sdkmetric.WithInterval(5*time.Second),
            ),
        ),
    )

    // Set global meter provider
    otel.SetMeterProvider(meterProvider)

    // Get meter
    meter := meterProvider.Meter("my-application")

    // Create counter
    counter, err := meter.Int64Counter(
        "custom_requests_total",
        metric.WithDescription("Total number of requests"),
    )
    if err != nil {
        log.Fatal(err)
    }

    // Create histogram
    histogram, err := meter.Float64Histogram(
        "custom_request_duration_seconds",
        metric.WithDescription("Request duration in seconds"),
    )
    if err != nil {
        log.Fatal(err)
    }

    // Record metrics
    counter.Add(ctx, 1,
        metric.WithAttributes(
            semconv.HTTPMethod("GET"),
            semconv.HTTPRoute("/api/users"),
        ),
    )

    start := time.Now()
    // ... do some work ...
    duration := time.Since(start).Seconds()
    histogram.Record(ctx, duration,
        metric.WithAttributes(
            semconv.HTTPMethod("GET"),
            semconv.HTTPRoute("/api/users"),
        ),
    )

    // Flush metrics
    meterProvider.Shutdown(ctx)
    
    log.Println("Metrics sent successfully!")
}
```

---

### Node.js Example

#### 1. Install Dependencies

```bash
npm install @opentelemetry/api @opentelemetry/sdk-node \
  @opentelemetry/exporter-metrics-otlp-grpc \
  @opentelemetry/resources @opentelemetry/semantic-conventions
```

#### 2. Send Metrics

```javascript
const { MeterProvider, PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-grpc');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');

// Create resource
const resource = new Resource({
  [SemanticResourceAttributes.SERVICE_NAME]: 'my-node-app',
  [SemanticResourceAttributes.SERVICE_VERSION]: '1.0.0',
});

// Create OTLP exporter
const exporter = new OTLPMetricExporter({
  url: 'otel-collector-agent:4317',
});

// Create meter provider
const meterProvider = new MeterProvider({
  resource: resource,
  readers: [
    new PeriodicExportingMetricReader({
      exporter: exporter,
      exportIntervalMillis: 5000,
    }),
  ],
});

// Get meter
const meter = meterProvider.getMeter('my-application');

// Create counter
const requestCounter = meter.createCounter('custom_api_requests_total', {
  description: 'Total API requests',
});

// Create histogram
const requestDuration = meter.createHistogram('custom_api_request_duration_seconds', {
  description: 'API request duration',
  unit: 's',
});

// Create observable gauge
const memoryGauge = meter.createObservableGauge('application_memory_usage_bytes', {
  description: 'Memory usage in bytes',
});

memoryGauge.addCallback((result) => {
  const used = process.memoryUsage().heapUsed;
  result.observe(used, { type: 'heap' });
});

// Record metrics
requestCounter.add(1, { 
  endpoint: '/api/users', 
  method: 'GET' 
});

const start = Date.now();
// ... do some work ...
const duration = (Date.now() - start) / 1000;
requestDuration.record(duration, { 
  endpoint: '/api/users', 
  method: 'GET' 
});

console.log('Metrics sent successfully!');

// Graceful shutdown
process.on('SIGTERM', () => {
  meterProvider.shutdown()
    .then(() => console.log('Metrics provider shut down'))
    .catch((err) => console.error('Error shutting down', err));
});
```

---

### Java Example

#### 1. Add Dependencies (Maven)

```xml
<dependencies>
    <dependency>
        <groupId>io.opentelemetry</groupId>
        <artifactId>opentelemetry-api</artifactId>
        <version>1.31.0</version>
    </dependency>
    <dependency>
        <groupId>io.opentelemetry</groupId>
        <artifactId>opentelemetry-sdk</artifactId>
        <version>1.31.0</version>
    </dependency>
    <dependency>
        <groupId>io.opentelemetry</groupId>
        <artifactId>opentelemetry-exporter-otlp</artifactId>
        <version>1.31.0</version>
    </dependency>
</dependencies>
```

#### 2. Send Metrics

```java
import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.metrics.LongCounter;
import io.opentelemetry.api.metrics.Meter;
import io.opentelemetry.exporter.otlp.metrics.OtlpGrpcMetricExporter;
import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.metrics.SdkMeterProvider;
import io.opentelemetry.sdk.metrics.export.PeriodicMetricReader;
import io.opentelemetry.sdk.resources.Resource;
import io.opentelemetry.semconv.resource.attributes.ResourceAttributes;

import java.time.Duration;

public class MetricsExample {
    public static void main(String[] args) {
        // Create resource
        Resource resource = Resource.getDefault()
            .merge(Resource.create(Attributes.builder()
                .put(ResourceAttributes.SERVICE_NAME, "my-java-app")
                .put(ResourceAttributes.SERVICE_VERSION, "1.0.0")
                .build()));

        // Create OTLP exporter
        OtlpGrpcMetricExporter exporter = OtlpGrpcMetricExporter.builder()
            .setEndpoint("http://otel-collector-agent:4317")
            .build();

        // Create meter provider
        SdkMeterProvider meterProvider = SdkMeterProvider.builder()
            .setResource(resource)
            .registerMetricReader(
                PeriodicMetricReader.builder(exporter)
                    .setInterval(Duration.ofSeconds(5))
                    .build()
            )
            .build();

        // Create OpenTelemetry instance
        OpenTelemetry openTelemetry = OpenTelemetrySdk.builder()
            .setMeterProvider(meterProvider)
            .build();

        // Get meter
        Meter meter = openTelemetry.getMeter("my-application");

        // Create counter
        LongCounter requestCounter = meter.counterBuilder("custom_api_requests_total")
            .setDescription("Total API requests")
            .build();

        // Record metrics
        requestCounter.add(1, Attributes.builder()
            .put("endpoint", "/api/users")
            .put("method", "GET")
            .build());

        System.out.println("Metrics sent successfully!");

        // Shutdown
        meterProvider.shutdown();
    }
}
```

---

## 🧪 Testing Metrics

### Using curl (HTTP)

```bash
# Send test metric using OTLP HTTP
curl -X POST http://otel-collector-agent:4318/v1/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "resourceMetrics": [{
      "resource": {
        "attributes": [{
          "key": "service.name",
          "value": {"stringValue": "test-service"}
        }]
      },
      "scopeMetrics": [{
        "scope": {"name": "test"},
        "metrics": [{
          "name": "custom_test_metric",
          "sum": {
            "dataPoints": [{
              "asInt": "1",
              "timeUnixNano": "'$(date +%s%N)'"
            }],
            "aggregationTemporality": 2,
            "isMonotonic": true
          }
        }]
      }]
    }]
  }'
```

### Verify in Prometheus

```bash
# Port-forward gateway
kubectl port-forward -n custom-metrics svc/otel-collector-gateway 9464:9464

# Check metrics
curl http://localhost:9464/metrics | grep custom_test_metric
```

---

## 📊 Common Metric Patterns

### 1. Request Counter with Labels

```python
request_counter.add(1, {
    "endpoint": "/api/users",
    "method": "GET",
    "status": "200",
    "region": "us-east-1"
})
```

### 2. Duration Histogram

```python
import time

start = time.time()
# Process request
duration = time.time() - start

request_duration.record(duration, {
    "endpoint": "/api/users",
    "method": "GET"
})
```

### 3. Gauge for Current State

```python
def get_queue_size():
    return len(task_queue)

queue_size_gauge = meter.create_observable_gauge(
    name="business_queue_size",
    callbacks=[lambda options: [(get_queue_size(), {})]]
)
```

### 4. Error Rate

```python
error_counter = meter.create_counter(
    name="application_errors_total",
    description="Total errors"
)

try:
    # Process request
    pass
except Exception as e:
    error_counter.add(1, {
        "error_type": type(e).__name__,
        "endpoint": "/api/users"
    })
```

---

## 🎯 Best Practices

### Metric Naming

- ✅ **Good**: `custom_api_requests_total`, `application_error_count`
- ❌ **Bad**: `myMetric`, `counter1`, `test_debug_metric`

### Labels/Attributes

- Use consistent label names
- Avoid high cardinality (e.g., user IDs, timestamps)
- Keep label count reasonable (< 10 per metric)

### Example:

```python
# ✅ Good - Low cardinality
counter.add(1, {
    "endpoint": "/api/users",
    "method": "GET",
    "status_code": "200"
})

# ❌ Bad - High cardinality
counter.add(1, {
    "user_id": "12345",  # Too many unique values!
    "timestamp": "2025-10-28T10:30:00Z",  # Changes constantly!
    "request_id": "abc-def-ghi"  # Unique per request!
})
```

---

## 📞 Support

For issues or questions, refer to:
- [Main README](../README.md)
- [Configuration Guide](configuration.md)
- [Deployment Guide](deployment.md)

---

**Document Version**: 1.0  
**Last Updated**: October 2025
