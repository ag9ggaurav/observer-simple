# 📧 Email Integration Complete - Ready to Deploy!

## ✅ What's Been Done

1. **Gmail Email Service Created**
   - File: `backend/services/gmail_service.py`
   - Uses SMTP with App Password authentication
   - Sends HTML-formatted alert emails with severity colors

2. **Configuration Updated**
   - `backend/config.py`: Added email settings
   - `k8s/mcp-query-service.yaml`: Added email environment variables from secret

3. **Alert Manager Enhanced**
   - `backend/models/alert_manager.py`: 
     - Initializes email service on startup
     - Sends email when alerts trigger
     - Validates recipient email addresses
     - Logs email sending status

4. **Deployment Scripts Ready**
   - `deploy-with-email.sh`: Full automated deployment
   - `quick-deploy-email.sh`: Quick one-liner commands
   - `DEPLOY-EMAIL-COMMANDS.md`: Manual step-by-step guide

5. **Changes Committed and Pushed**
   - Commit: `7b5ab23` - "Add quick deployment script for email integration"
   - Branch: `development`
   - All files pushed to GitHub

## 🚀 Deploy on Server

**SSH to your server and run:**

```bash
ssh abishek@10.7.254.20

# Pull latest code
cd ~/development/observer-simple
git pull origin development

# Run quick deployment (all-in-one)
bash quick-deploy-email.sh
```

**Or copy-paste these commands:**

```bash
# 1. Create secret
kubectl create secret generic mcp-gmail-config -n platform-services --from-literal=GMAIL_ADDRESS='observesimple@gmail.com' --from-literal=GMAIL_APP_PASSWORD='jqafwqdmxwmheqzi' --from-literal=EMAIL_ENABLED='true' --from-literal=EMAIL_PROVIDER='gmail'

# 2. Build and deploy
cd ~/development/observer-simple/platform-service-v2/svcs/mcp-query-service
nerdctl build -t mcp-query-service:latest .
cd ../..
kubectl apply -f k8s/mcp-query-service.yaml
kubectl rollout restart deployment/mcp-query-service -n platform-services

# 3. Wait for ready (about 30 seconds)
kubectl wait --for=condition=available --timeout=120s deployment/mcp-query-service -n platform-services

# 4. Check it worked
kubectl logs -n platform-services -l app=mcp-query-service --tail=20 | grep -i email
```

**Expected log output:**
```
✅ Email service initialized: observesimple@gmail.com
```

## 📬 Update Your Alert

```bash
# Add email notification to your existing alert
curl -X PUT http://10.7.254.20:30082/api/alerts/1 \
  -H "Content-Type: application/json" \
  -d '{"notification_channels": ["observesimple@gmail.com"]}'
```

## 🧪 Test Email Notifications

### Option 1: CPU Load Test (Recommended)
```bash
cd ~/development/observer-simple
python3 cpu-load-test.py --load 0.7 --duration 120
```

This will:
- Generate 70% CPU load for 2 minutes
- Trigger the "High CPU Usage Alert"
- Send email to `observesimple@gmail.com`

### Option 2: Manual Alert Check
```bash
curl -X POST http://10.7.254.20:30082/api/alerts/1/check
```

## 📧 Expected Email

**Subject:** `⚠️ [WARNING] High CPU Usage Alert`

**Body:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ WARNING: Alert Triggered
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Alert Name: High CPU Usage Alert
Metric: instance:node_cpu_utilisation:rate5m
Current Value: 0.476
Threshold: > 0.390
Triggered: 2025-11-14 14:30:00

[View in Dashboard] → http://10.7.254.20:30082/alerts
```

## ✅ Verification Steps

1. **Check email service initialized:**
   ```bash
   kubectl logs -n platform-services -l app=mcp-query-service --tail=50 | grep "Email service"
   ```
   Should see: `✅ Email service initialized: observesimple@gmail.com`

2. **Verify alert has email configured:**
   ```bash
   curl http://10.7.254.20:30082/api/alerts/1
   ```
   Should show: `"notification_channels": ["observesimple@gmail.com"]`

3. **Check email sent after trigger:**
   ```bash
   kubectl logs -n platform-services -l app=mcp-query-service --tail=100 | grep "📧"
   ```
   Should see: `📧 Alert email sent to 1 recipient(s)`

4. **Check Gmail inbox:**
   - Go to: https://mail.google.com
   - Login: `observesimple@gmail.com`
   - Look for email with ⚠️ emoji in subject

## 🔧 Troubleshooting

### No email received?

```bash
# Check if alert triggered
curl http://10.7.254.20:30082/api/alerts/1/history

# Check pod logs for errors
kubectl logs -n platform-services -l app=mcp-query-service --tail=200 | grep -E "(error|Error|ERROR)"

# Verify secret exists
kubectl get secret mcp-gmail-config -n platform-services

# Check environment variables in pod
kubectl exec -it -n platform-services deployment/mcp-query-service -- env | grep -E "(EMAIL|GMAIL)"
```

### "SMTP Authentication Error"

Double-check the app password is correct:
```bash
kubectl get secret mcp-gmail-config -n platform-services -o jsonpath='{.data.GMAIL_APP_PASSWORD}' | base64 -d
```
Should output: `jqafwqdmxwmheqzi`

### Email goes to Spam

- Mark as "Not Spam" in Gmail
- Add `observesimple@gmail.com` to contacts

## 📊 Architecture

```
Alert Manager (alert_manager.py)
    ↓
Check Alert Conditions
    ↓
Alert Triggered? → Yes
    ↓
Gmail Service (gmail_service.py)
    ↓
SMTP TLS Connection (smtp.gmail.com:587)
    ↓
Send HTML Email
    ↓
Recipient Inbox (observesimple@gmail.com)
```

## 🎯 Configuration

**Gmail Account:** `observesimple@gmail.com`  
**App Password:** `jqafwqdmxwmheqzi`  
**SMTP Server:** `smtp.gmail.com:587`  
**Security:** TLS encryption  
**Daily Limit:** 500 emails/day (Gmail free tier)

## 📁 Files Modified

- ✅ `backend/config.py` - Added email settings
- ✅ `backend/models/alert_manager.py` - Integrated email service
- ✅ `k8s/mcp-query-service.yaml` - Added secret environment variables
- ✅ `backend/services/gmail_service.py` - New Gmail email service
- ✅ `deploy-with-email.sh` - Automated deployment script
- ✅ `quick-deploy-email.sh` - Quick deployment commands

## 🎉 Ready to Go!

Your email integration is **100% complete and ready to deploy**. Just run the commands above on your server and test with the CPU load script!

**Timeline:**
- Deployment: ~2 minutes
- First alert + email: ~2 minutes (during CPU test)
- **Total: 4 minutes to working email alerts** 📧✨
