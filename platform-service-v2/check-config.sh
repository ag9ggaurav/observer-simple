#!/bin/bash

echo "Checking if k8s/home-service.yaml has the service URL configs..."
echo ""

grep -A 3 "SMART_OBSERVE_URL" k8s/home-service.yaml || echo "❌ SMART_OBSERVE_URL NOT FOUND in k8s/home-service.yaml"
echo ""

echo "Current ConfigMap in cluster:"
kubectl get configmap home-service-config -n platform-services -o yaml | grep -A 10 "data:"
