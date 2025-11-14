#!/usr/bin/env python3
"""
Test script matching your architecture - HTTP endpoint
"""

from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader, AggregationTemporality
from opentelemetry.sdk.metrics import MeterProvider, Counter, Histogram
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
                # Basic auth: base64 encoded "username:password"
                # Using platform-api credentials
                'Authorization': 'Basic cGxhdGZvcm0tYXBpOmIxN2UzYTBkYTlmNGRmYWEwY2RmYmE0ZDg4ZTA3ODRhMzY4Yzg3N2VjYzJhZTcxYjhkN2Y2OTI1NjU0Y2VjY2I='
            },
            preferred_temporality={
                Counter: AggregationTemporality.DELTA,
                Histogram: AggregationTemporality.DELTA
            }
        ),
        export_interval_millis=10 * 1000  # Export every 10 seconds
    )

    resource = Resource(attributes={
        SERVICE_NAME: 'svc-api-gateway'
    })

    meterProvider = MeterProvider(resource=resource, metric_readers=[reader])
    metrics.set_meter_provider(meterProvider)
    meter = metrics.get_meter('platform.metrics')

    # Create approved metrics
    cpu_counter = meter.create_counter(
        'platform_cpu_usage',
        'count',
        'CPU usage counter for platform services'
    )

    api_latency = meter.create_histogram(
        'platform_api_latency',
        'ms',
        'API latency for platform services'
    )

    print("🚀 Sending metrics to OTel Gateway HTTP endpoint...")
    print("📊 Endpoint: http://localhost:30318/v1/metrics (NodePort)")
    print("🔐 Authentication: Basic Auth (platform-api)")
    print("✅ Approved metric: platform_cpu_usage")
    print("✅ API latency histogram: platform_api_latency") 
    print("Press Ctrl+C to stop\n")

    counter = 0
    while True:
        # Increment CPU counter
        cpu_counter.add(random.randint(1, 100), {'host': 'server-01', 'region': 'us-west-2'})
        
        # Record API latency
        api_latency.record(random.randint(10, 500), {'endpoint': '/api/users', 'method': 'GET'})
        
        counter += 1
        if counter % 6 == 0:  # Print every minute (6 * 10s)
            print(f"[{counter//6}m] ✅ Sent metrics to OTel Gateway")
        
        time.sleep(10)
