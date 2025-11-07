#!/usr/bin/env python3
"""
Test script to send metrics to OTel Collector
This sends the approved platform_cpu_usage metric to verify the pipeline
"""

import time
import random
from opentelemetry import metrics
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader
from opentelemetry.exporter.otlp.proto.grpc.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.resources import Resource

# Configure the OTLP exporter to send to OTel Agent
# The agent is exposed as a DaemonSet, so we need to find a node IP or use port-forward
otlp_exporter = OTLPMetricExporter(
    endpoint="localhost:4317",  # Port-forward the OTel agent service
    insecure=True,
)

# Create a metric reader that exports every 10 seconds
reader = PeriodicExportingMetricReader(otlp_exporter, export_interval_millis=10000)

# Create resource with service information
resource = Resource.create({
    "service.name": "svc-api-gateway",
    "service.namespace": "team-platform",
})

# Set up the MeterProvider
provider = MeterProvider(resource=resource, metric_readers=[reader])
metrics.set_meter_provider(provider)

# Get a meter
meter = metrics.get_meter("platform.metrics")

# Create the counter for platform_cpu_usage
cpu_counter = meter.create_counter(
    name="platform_cpu_usage",
    description="CPU usage metric for platform services",
    unit="1",
)

print("🚀 Starting to send platform_xpu_usage metrics to OTel Collector...")
print("📊 Sending metrics every 5 seconds")
print("🔄 Exporting to OTel every 10 seconds")
print("Press Ctrl+C to stop\n")

try:
    counter = 0
    while True:
        # Simulate CPU usage values
        cpu_value = random.randint(1, 100)
        
        # Add attributes (dimensions) as defined in the metric
        cpu_counter.add(
            cpu_value,
            {
                "host": "server-01",
                "region": "us-west-2",
            }
        )
        
        counter += 1
        print(f"[{counter}] ✅ Sent platform_cpu_usage = {cpu_value} (host=server-01, region=us-west-2)")
        
        time.sleep(5)

except KeyboardInterrupt:
    print("\n\n⏹️  Stopping metric sender...")
    print(f"📈 Total metrics sent: {counter}")
