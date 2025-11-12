#!/bin/bash
set -e

echo "================================================"
echo "🔧 Rebuilding Smart Observe with DB Path Fix"
echo "================================================"

cd ~/development/observer-simple/platform-service-v2

echo ""
echo "📦 Building Smart Observe Service..."
docker build --no-cache -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .

echo ""
echo "💾 Loading into containerd..."
docker save smart-observe-service:latest -o /tmp/smart-observe.tar
sudo nerdctl --namespace k8s.io load -i /tmp/smart-observe.tar
rm /tmp/smart-observe.tar

echo ""
echo "🗑️ Deleting old pod to force restart..."
kubectl delete pod -n platform-services -l app=smart-observe-service

echo ""
echo "⏳ Waiting for new pod to be ready..."
kubectl wait --for=condition=ready pod -n platform-services -l app=smart-observe-service --timeout=120s

echo ""
echo "✅ Deployment complete!"
echo ""

POD_NAME=$(kubectl get pod -n platform-services -l app=smart-observe-service -o jsonpath='{.items[0].metadata.name}')
echo "📦 New Pod: $POD_NAME"

echo ""
echo "📋 Checking logs for database initialization..."
kubectl logs -n platform-services $POD_NAME | grep -i "database"

echo ""
echo "🌱 Now run ./seed-smart-observe.sh to populate teams and services"
