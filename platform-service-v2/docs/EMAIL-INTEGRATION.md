# Microsoft Outlook Email Integration Guide

## Quick Setup (5 minutes)

### Step 1: Register App in Azure AD

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** → **App registrations**
3. Click **New registration**
   - **Name**: `MCP-Alert-Service`
   - **Supported account types**: Accounts in this organizational directory only
   - Click **Register**

4. **Copy these values:**
   - **Application (client) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
   - **Directory (tenant) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

### Step 2: Create Client Secret

1. Go to **Certificates & secrets**
2. Click **New client secret**
   - **Description**: `MCP Alert Secret`
   - **Expires**: 24 months
   - Click **Add**
3. **IMPORTANT**: Copy the **Value** immediately (you won't see it again!)

### Step 3: Grant Permissions

1. Go to **API permissions**
2. Click **Add a permission**
3. Choose **Microsoft Graph** → **Application permissions**
4. Search and add: `Mail.Send`
5. Click **Grant admin consent for [YourOrg]**
6. Verify status shows green checkmark

### Step 4: Configure MCP Service

Add these environment variables to your Kubernetes ConfigMap:

```bash
# On k8s-master
kubectl create secret generic mcp-email-config -n platform-services \
  --from-literal=AZURE_TENANT_ID='your-tenant-id' \
  --from-literal=AZURE_CLIENT_ID='your-client-id' \
  --from-literal=AZURE_CLIENT_SECRET='your-client-secret' \
  --from-literal=SENDER_EMAIL='alerts@yourcompany.com' \
  --from-literal=EMAIL_ENABLED='true'
```

### Step 5: Update Deployment

Update `k8s/mcp-query-service.yaml` to include email secret:

```yaml
env:
- name: AZURE_TENANT_ID
  valueFrom:
    secretKeyRef:
      name: mcp-email-config
      key: AZURE_TENANT_ID
- name: AZURE_CLIENT_ID
  valueFrom:
    secretKeyRef:
      name: mcp-email-config
      key: AZURE_CLIENT_ID
- name: AZURE_CLIENT_SECRET
  valueFrom:
    secretKeyRef:
      name: mcp-email-config
      key: AZURE_CLIENT_SECRET
- name: SENDER_EMAIL
  valueFrom:
    secretKeyRef:
      name: mcp-email-config
      key: SENDER_EMAIL
- name: EMAIL_ENABLED
  valueFrom:
    secretKeyRef:
      name: mcp-email-config
      key: EMAIL_ENABLED
```

### Step 6: Update Alert to Include Email

When creating an alert, add your email to `notification_channels`:

```json
{
  "name": "High CPU Usage Alert",
  "metric": "instance:node_cpu_utilisation:rate5m",
  "condition": {
    "type": "threshold",
    "operator": ">",
    "value": 0.39
  },
  "severity": "warning",
  "notification_channels": ["your-email@yourcompany.com"]
}
```

### Step 7: Test Email Service

```bash
# SSH to server
ssh abishek@10.7.254.20

# Test email sending
cd ~/development/observer-simple/platform-service-v2/svcs/mcp-query-service

# Run test script
python3 -c "
import os
os.environ['AZURE_TENANT_ID'] = 'your-tenant-id'
os.environ['AZURE_CLIENT_ID'] = 'your-client-id'
os.environ['AZURE_CLIENT_SECRET'] = 'your-client-secret'
os.environ['SENDER_EMAIL'] = 'alerts@yourcompany.com'

from backend.services.email_service import OutlookEmailService

email_service = OutlookEmailService(
    tenant_id=os.getenv('AZURE_TENANT_ID'),
    client_id=os.getenv('AZURE_CLIENT_ID'),
    client_secret=os.getenv('AZURE_CLIENT_SECRET'),
    sender_email=os.getenv('SENDER_EMAIL')
)

# Send test email
result = email_service.send_alert_email(
    alert_name='Test Alert',
    metric='test_metric',
    current_value=75.5,
    threshold=50.0,
    operator='>',
    severity='warning',
    timestamp='2025-11-14T10:00:00',
    recipients=['your-email@yourcompany.com'],
    dashboard_url='http://10.7.254.20:30082/alerts'
)

print(f'Email sent: {result}')
"
```

## Email Format

When an alert triggers, recipients will receive:

**Subject**: `⚠️ [WARNING] Alert: High CPU Usage Alert`

**Body**:
```
⚠️ WARNING Alert: High CPU Usage Alert

Metric: instance:node_cpu_utilisation:rate5m
Current Value: 0.4758
Threshold: > 0.39
Timestamp: 2025-11-14T03:08:05

[View Dashboard Button]
```

## Troubleshooting

### "Insufficient privileges" error
- Ensure you clicked **"Grant admin consent"** in API permissions
- Verify `Mail.Send` permission is present and consented

### "Invalid client secret" error
- Client secret might have expired
- Generate a new secret in Azure Portal

### "User not found" error
- `SENDER_EMAIL` must be a valid mailbox in your organization
- Use a shared mailbox or service account

### Email not received
- Check spam/junk folder
- Verify recipient email is correct
- Check Azure AD sign-in logs for any blocks

## Advanced Configuration

### Multiple Recipients
```json
{
  "notification_channels": [
    "user1@company.com",
    "user2@company.com",
    "team-alerts@company.com"
  ]
}
```

### Severity-Based Recipients
Edit `notification_channels` based on severity:
- **Critical**: On-call team
- **Warning**: Team distribution list
- **Info**: Monitoring dashboard only

## Next Steps

1. Complete Azure AD setup (5 min)
2. Configure Kubernetes secrets
3. Update and redeploy MCP service
4. Update your alert with email address
5. Test with CPU load script

Your alerts will now send emails automatically when triggered! 📧
