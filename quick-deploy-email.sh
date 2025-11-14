#!/bin/bash
# Quick deployment commands - Copy and paste into your SSH session

# 1. Create Gmail secret
kubectl create secret generic mcp-gmail-config -n platform-services --from-literal=GMAIL_ADDRESS='observesimple@gmail.com' --from-literal=GMAIL_APP_PASSWORD='jqafwqdmxwmheqzi' --from-literal=EMAIL_ENABLED='true' --from-literal=EMAIL_PROVIDER='gmail'

# 2. Build image
cd ~/development/observer-simple/platform-service-v2/svcs/mcp-query-service && nerdctl build -t mcp-query-service:latest .

# 3. Apply deployment
cd ~/development/observer-simple/platform-service-v2 && kubectl apply -f k8s/mcp-query-service.yaml

# 4. Restart
kubectl rollout restart deployment/mcp-query-service -n platform-services && kubectl wait --for=condition=available --timeout=120s deployment/mcp-query-service -n platform-services

# 5. Check status
kubectl get pods -n platform-services -l app=mcp-query-service && kubectl logs -n platform-services -l app=mcp-query-service --tail=30 | grep -i email

# 6. Update alert with email
curl -X PUT http://10.7.254.20:30082/api/alerts/1 -H "Content-Type: application/json" -d '{"notification_channels": ["observesimple@gmail.com"]}'

echo "✅ Deployment complete! Run CPU test: python3 cpu-load-test.py --load 0.7 --duration 120"
