#!/usr/bin/env python3
"""
Test script to send a NON-APPROVED metric to verify filtering works
This metric should be BLOCKED by the OTel Gateway filter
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
            endpoint='http://localhost:30318/v1/metrics',
            headers={
                'Authorization': 'Basic cGxhdGZvcm0tYXBpOmIxN2UzYTBkYTlmNGRmYWEwY2RmYmE0ZDg4ZTA3ODRhMzY4Yzg3N2VjYzJhZTcxYjhkN2Y2OTI1NjU0Y2VjY2I='
            },
            preferred_temporality={
                Counter: AggregationTemporality.DELTA,
            }
        ),
        export_interval_millis=10 * 1000
    )

    resource = Resource(attributes={
        SERVICE_NAME: 'test-blocked-service'
    })

    meterProvider = MeterProvider(resource=resource, metric_readers=[reader])
    metrics.set_meter_provider(meterProvider)
    meter = metrics.get_meter('test.metrics')

    # Create a metric that is NOT in the approved list
    blocked_counter = meter.create_counter(
        'unauthorized_metric',
        unit='',
        description='This metric should be BLOCKED by the filter'
    )

    print("🚀 Sending UNAUTHORIZED metric to OTel Gateway...")
    print("📊 Endpoint: http://localhost:30318/v1/metrics")
    print("❌ Metric Name: unauthorized_metric (NOT APPROVED)")
    print("🛡️  Expected: Should be BLOCKED by filter")
    print("Press Ctrl+C to stop\n")

    counter = 0
    while True:
        blocked_counter.add(random.randint(1, 100), {'test': 'blocked'})
        
        counter += 1
        if counter % 6 == 0:
            print(f"[{counter//6}m] 📤 Sent unauthorized_metric (should be filtered)")
        
        time.sleep(10)
