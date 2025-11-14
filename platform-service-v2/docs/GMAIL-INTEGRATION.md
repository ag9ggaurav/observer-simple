# Gmail Email Integration - Quick Setup

## 🚀 Super Simple Setup (2 minutes!)

### Step 1: Get Gmail App Password

1. **Enable 2-Factor Authentication** (if not already):
   - Go to https://myaccount.google.com/security
   - Click **2-Step Verification** → Follow setup

2. **Generate App Password**:
   - Go to https://myaccount.google.com/apppasswords
   - Select app: **Mail**
   - Select device: **Other (Custom name)**
   - Type: `MCP Alert Service`
   - Click **Generate**
   - **Copy the 16-character password** (format: `xxxx xxxx xxxx xxxx`)

### Step 2: Configure on Server

```bash
# SSH to server
ssh abishek@10.7.254.20

# Create Kubernetes secret with Gmail credentials
kubectl create secret generic mcp-gmail-config -n platform-services \
  --from-literal=GMAIL_ADDRESS='your-email@gmail.com' \
  --from-literal=GMAIL_APP_PASSWORD='abcdefghijklmnop' \
  --from-literal=EMAIL_ENABLED='true' \
  --from-literal=EMAIL_PROVIDER='gmail'

# Verify secret created
kubectl get secret mcp-gmail-config -n platform-services
```

### Step 3: Update MCP Deployment

```bash
cd ~/development/observer-simple

# Edit k8s deployment
nano platform-service-v2/k8s/mcp-query-service.yaml
```

Add these environment variables under `env:` section:

```yaml
        - name: EMAIL_ENABLED
          valueFrom:
            secretKeyRef:
              name: mcp-gmail-config
              key: EMAIL_ENABLED
        - name: EMAIL_PROVIDER
          valueFrom:
            secretKeyRef:
              name: mcp-gmail-config
              key: EMAIL_PROVIDER
        - name: GMAIL_ADDRESS
          valueFrom:
            secretKeyRef:
              name: mcp-gmail-config
              key: GMAIL_ADDRESS
        - name: GMAIL_APP_PASSWORD
          valueFrom:
            secretKeyRef:
              name: mcp-gmail-config
              key: GMAIL_APP_PASSWORD
```

Apply changes:

```bash
kubectl apply -f platform-service-v2/k8s/mcp-query-service.yaml
kubectl rollout restart deployment/mcp-query-service -n platform-services
```

### Step 4: Test Email

```bash
# Test script
python3 << 'EOF'
import os
os.chdir('/root/development/observer-simple/platform-service-v2/svcs/mcp-query-service')

# Set test credentials
os.environ['GMAIL_ADDRESS'] = 'your-email@gmail.com'
os.environ['GMAIL_APP_PASSWORD'] = 'your-app-password'

from backend.services.gmail_service import GmailEmailService

email_service = GmailEmailService(
    sender_email=os.getenv('GMAIL_ADDRESS'),
    app_password=os.getenv('GMAIL_APP_PASSWORD')
)

# Send test alert
result = email_service.send_alert_email(
    alert_name='🧪 Test Alert - MCP Service',
    metric='test_metric',
    current_value=85.5,
    threshold=70.0,
    operator='>',
    severity='warning',
    timestamp='2025-11-14T10:00:00',
    recipients=['your-recipient@gmail.com'],  # Can be any email!
    dashboard_url='http://10.7.254.20:30082/alerts'
)

print(f'✅ Email sent successfully!' if result else '❌ Email failed')
EOF
```

### Step 5: Update Your Alert

In the MCP UI (http://10.7.254.20:30082/alerts):

1. Click on **"High CPU Usage Alert"**
2. Click **Edit** (pencil icon)
3. Update **Notification Channels** to include your email:
   ```
   your-email@gmail.com
   ```
4. Click **Save**

## 📧 What You'll Receive

When alerts trigger, you'll get emails like:

**Subject:** `⚠️ [WARNING] High CPU Usage Alert`

**Body:**
- Beautiful HTML formatting
- Alert details (metric, value, threshold)
- Direct link to dashboard
- Color-coded by severity

## 🎯 Multiple Recipients

You can send to multiple emails (Gmail, Outlook, any provider):

```json
{
  "notification_channels": [
    "admin@gmail.com",
    "team@company.com",
    "alerts@outlook.com"
  ]
}
```

## 🔧 Troubleshooting

### "Username and Password not accepted"
- Make sure you're using the **App Password**, not your regular Gmail password
- App password should be 16 characters (remove spaces)

### "SMTP Authentication Error"
- Double-check 2-Factor Authentication is enabled
- Regenerate App Password if needed

### Gmail "Less secure app" warning
- **Ignore this** - App Passwords are the secure, recommended method
- No need to enable "less secure apps"

### Email goes to Spam
- First time might go to spam
- Mark as "Not Spam" to train Gmail
- Add sender to contacts

## ⚡ Quick Commands

```bash
# View current secret
kubectl get secret mcp-gmail-config -n platform-services -o yaml

# Update Gmail password
kubectl create secret generic mcp-gmail-config -n platform-services \
  --from-literal=GMAIL_APP_PASSWORD='new-password' \
  --dry-run=client -o yaml | kubectl apply -f -

# Restart service to pick up changes
kubectl rollout restart deployment/mcp-query-service -n platform-services

# Check logs for email sending
kubectl logs -f deployment/mcp-query-service -n platform-services | grep -i email
```

## 📝 Example Alert Configuration

```json
{
  "name": "Critical CPU Alert",
  "metric": "instance:node_cpu_utilisation:rate5m",
  "condition": {
    "type": "threshold",
    "operator": ">",
    "value": 0.8
  },
  "severity": "critical",
  "notification_channels": [
    "oncall@company.com",
    "admin@gmail.com"
  ]
}
```

## ✅ Benefits of Gmail Method

- ✅ **No Azure setup needed**
- ✅ **Works in 2 minutes**
- ✅ **Free (Gmail quotas: 500 emails/day)**
- ✅ **Can send to ANY email address**
- ✅ **Reliable delivery**

Your alerts will now email you automatically when triggered! 📧🚨
