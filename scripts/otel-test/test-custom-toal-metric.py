#!/usr/bin/env python3
"""
Test script to send custom_toal metric to OTel Gateway
Matches the approved metric in Smart Observe UI
"""

from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader, AggregationTemporality
from opentelemetry.sdk.metrics import MeterProvider, Counter
from opentelemetry import metrics
from opentelemetry.sdk.resources import SERVICE_NAME, Resource

import time
import random

if __name__ == '__main__':
    reader = PeriodicExportingMetricReader(
        exporter=OTLPMetricExporter(
            # OTel Gateway HTTP endpoint via NodePort with authentication
            endpoint='http://localhost:30318/v1/metrics',
            headers={
                # Basic auth: base64 encoded "platform-api:b17e3a0da9f4dfaa0cdfba4d88e0784a368c877ecc2ae71b8d7f6925654ceccb"
                'Authorization': 'Basic cGxhdGZvcm0tYXBpOmIxN2UzYTBkYTlmNGRmYWEwY2RmYmE0ZDg4ZTA3ODRhMzY4Yzg3N2VjYzJhZTcxYjhkN2Y2OTI1NjU0Y2VjY2I='
            },
            preferred_temporality={
                Counter: AggregationTemporality.DELTA,
            }
        ),
        export_interval_millis=10 * 1000  # Export every 10 seconds
    )

    resource = Resource(attributes={
        SERVICE_NAME: 'test-custom-toal-service'
    })

    meterProvider = MeterProvider(resource=resource, metric_readers=[reader])
    metrics.set_meter_provider(meterProvider)
    meter = metrics.get_meter('custom.metrics')

    # Create custom_toal counter metric (matching UI)
    custom_toal_counter = meter.create_counter(
        'custom_toal',
        unit='count',
        description='Custom total counter with node dimension'
    )

    print("🚀 Sending custom_toal metric to OTel Gateway HTTP endpoint...")
    print("📊 Endpoint: http://localhost:30318/v1/metrics (NodePort)")
    print("🔐 Authentication: Basic Auth (platform-api)")
    print("✅ Metric Name: custom_toal")
    print("📍 Type: counter")
    print("📍 Dimension: node (cardinality: 4)")
    print("💰 Estimated Cost: $0.01/mo")
    print("Press Ctrl+C to stop\n")

    counter = 0
    # 4 nodes matching the cardinality in the UI
    nodes = ['node-1', 'node-2', 'node-3', 'node-4']
    
    while True:
        # Send custom_toal metric for each node
        for node in nodes:
            value = random.randint(1, 10)
            custom_toal_counter.add(value, {'node': node})
        
        counter += 1
        if counter % 6 == 0:  # Print every minute (6 * 10s)
            print(f"[{counter//6}m] ✅ Sent custom_toal metrics for {len(nodes)} nodes")
        
        time.sleep(10)
