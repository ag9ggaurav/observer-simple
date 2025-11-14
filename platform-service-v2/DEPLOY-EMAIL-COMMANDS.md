# MCP Email Integration - Deployment Commands

## Run these commands on your server (10.7.254.20)

```bash
# SSH to server
ssh abishek@10.7.254.20

# Navigate to project
cd ~/development/observer-simple/platform-service-v2

# Create Gmail secret
kubectl create secret generic mcp-gmail-config -n platform-services \
  --from-literal=GMAIL_ADDRESS='observesimple@gmail.com' \
  --from-literal=GMAIL_APP_PASSWORD='jqafwqdmxwmheqzi' \
  --from-literal=EMAIL_ENABLED='true' \
  --from-literal=EMAIL_PROVIDER='gmail'

# Build and deploy using the script
chmod +x deploy-with-email.sh
./deploy-with-email.sh
```

## Or Manual Deployment

```bash
# 1. Create secret
kubectl create secret generic mcp-gmail-config -n platform-services \
  --from-literal=GMAIL_ADDRESS='observesimple@gmail.com' \
  --from-literal=GMAIL_APP_PASSWORD='jqafwqdmxwmheqzi' \
  --from-literal=EMAIL_ENABLED='true' \
  --from-literal=EMAIL_PROVIDER='gmail'

# 2. Build image
cd svcs/mcp-query-service
nerdctl build -t mcp-query-service:latest .

# 3. Apply deployment
cd ../..
kubectl apply -f k8s/mcp-query-service.yaml

# 4. Restart to pick up changes
kubectl rollout restart deployment/mcp-query-service -n platform-services

# 5. Wait for ready
kubectl wait --for=condition=available --timeout=120s deployment/mcp-query-service -n platform-services

# 6. Check logs
kubectl logs -n platform-services -l app=mcp-query-service --tail=50 | grep -i email
```

## Update Alert to Enable Email

```bash
# Using curl to update the alert
curl -X PUT http://10.7.254.20:30082/api/alerts/1 \
  -H "Content-Type: application/json" \
  -d '{
    "notification_channels": ["observesimple@gmail.com"]
  }'
```

## Test Email Notifications

```bash
# Option 1: Run CPU load test
python3 cpu-load-test.py --load 0.7 --duration 120

# Option 2: Manually trigger alert check
curl -X POST http://10.7.254.20:30082/api/alerts/1/check
```

## Verify Email Sent

Check logs for email confirmation:
```bash
kubectl logs -n platform-services -l app=mcp-query-service --tail=100 | grep -E "(email|Email|📧)"
```

Expected output:
```
✅ Email service initialized: observesimple@gmail.com
📧 Alert email sent to 1 recipient(s)
```

## Check Email

- Go to: https://mail.google.com
- Login with: observesimple@gmail.com
- Look for email with subject: `⚠️ [WARNING] High CPU Usage Alert`

## Troubleshooting

```bash
# Check if secret exists
kubectl get secret mcp-gmail-config -n platform-services

# View secret (base64 encoded)
kubectl get secret mcp-gmail-config -n platform-services -o yaml

# Check pod environment variables
kubectl exec -it -n platform-services deployment/mcp-query-service -- env | grep -E "(EMAIL|GMAIL)"

# View full pod logs
kubectl logs -n platform-services -l app=mcp-query-service --tail=200
```
