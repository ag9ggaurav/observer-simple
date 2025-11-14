# Gmail 2-Factor Authentication Setup

## ⚠️ App Passwords Require 2FA First!

The error "The setting you are looking for is not available for your account" means **2-Factor Authentication is not enabled**.

## 🔐 Quick Setup (5 minutes)

### Step 1: Enable 2-Factor Authentication

1. **Go to Security Settings**:
   - Visit: https://myaccount.google.com/security
   - Scroll to **"How you sign in to Google"**
   - Click **"2-Step Verification"**

2. **Start Setup**:
   - Click **"Get Started"**
   - Enter your Gmail password when prompted
   - Verify your phone number

3. **Choose Verification Method**:
   - **Option A**: Text Message (SMS)
     - Enter your phone number
     - Click "Send"
     - Enter the 6-digit code you receive
   
   - **Option B**: Google Authenticator App (recommended)
     - Download "Google Authenticator" app on your phone
     - Scan the QR code shown
     - Enter the 6-digit code from the app

4. **Confirm**:
   - Click **"Turn On"** to enable 2FA
   - ✅ You'll see "2-Step Verification is on"

### Step 2: Generate App Password (NOW Available!)

1. **Go to App Passwords**:
   - Visit: https://myaccount.google.com/apppasswords
   - (This link will now work!)

2. **Create App Password**:
   - **Select app**: Choose "Mail"
   - **Select device**: Choose "Other (Custom name)"
   - Type: `MCP Alert Service`
   - Click **"Generate"**

3. **Copy the Password**:
   - You'll see a 16-character password like: `abcd efgh ijkl mnop`
   - **COPY THIS NOW** - you won't be able to see it again!
   - Remove spaces when using: `abcdefghijklmnop`

### Step 3: Configure MCP Service

Once you have the app password, run on your server:

```bash
ssh abishek@10.7.254.20

# Create Kubernetes secret
kubectl create secret generic mcp-gmail-config -n platform-services \
  --from-literal=GMAIL_ADDRESS='observesimple@gmail.com' \
  --from-literal=GMAIL_APP_PASSWORD='abcdefghijklmnop' \
  --from-literal=EMAIL_ENABLED='true' \
  --from-literal=EMAIL_PROVIDER='gmail'
```

## 🎯 Your Gmail Account

- **Email**: `observesimple@gmail.com`
- **App Password**: (Generate after enabling 2FA)

## 📱 2FA Methods Comparison

| Method | Setup Time | Convenience | Security |
|--------|-----------|-------------|----------|
| SMS Text | 2 min | ⭐⭐⭐ | ⭐⭐ |
| Authenticator App | 3 min | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| Security Key | 5 min | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

**Recommendation**: Start with SMS for quick setup, upgrade to Authenticator app later.

## 🔧 After 2FA is Enabled

You'll be able to:
- ✅ Generate unlimited App Passwords
- ✅ Use Gmail with third-party apps securely
- ✅ Revoke individual app passwords without changing your main password
- ✅ See which apps/devices are using your account

## ⚡ Quick Links

- Enable 2FA: https://myaccount.google.com/signinoptions/two-step-verification
- Generate App Password: https://myaccount.google.com/apppasswords (works AFTER 2FA enabled)
- Security Checkup: https://myaccount.google.com/security-checkup

## 🆘 Troubleshooting

### Can't find "App passwords" option
- ✅ Enable 2-Factor Authentication first
- ✅ Wait 1-2 minutes after enabling 2FA
- ✅ Refresh the page

### "This setting is hidden" when clicking App passwords
- Your organization might have disabled App passwords
- Use a personal Gmail account instead
- Or contact your G Suite admin

### Forgot to copy App Password
- Just generate a new one - no limit!
- Old password is automatically revoked

## 📧 Next Steps

1. ✅ Enable 2FA (5 minutes)
2. ✅ Generate App Password at https://myaccount.google.com/apppasswords
3. ✅ Copy the 16-character password
4. ✅ Tell me the password, and I'll configure the Kubernetes secret
5. ✅ Integrate email service into alerts
6. ✅ Test with CPU load script

Your alert emails will look like:

```
Subject: ⚠️ [WARNING] High CPU Usage Alert

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ WARNING: Alert Triggered
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Alert Name: High CPU Usage Alert
Metric: instance:node_cpu_utilisation:rate5m
Current Value: 0.476
Threshold: > 0.390
Triggered: 2025-11-14 10:00:00

[View in Dashboard] → http://10.7.254.20:30082/alerts
```

Almost there! Just enable 2FA and you're good to go! 🚀
