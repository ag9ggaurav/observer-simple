"""
Microsoft Graph Email Service for Alert Notifications
Sends emails via Microsoft Outlook/Office 365
"""
import requests
import logging
from typing import List, Dict, Any
import os

logger = logging.getLogger(__name__)


class OutlookEmailService:
    def __init__(
        self,
        tenant_id: str,
        client_id: str,
        client_secret: str,
        sender_email: str
    ):
        """
        Initialize Microsoft Graph API client for sending emails
        
        Args:
            tenant_id: Azure AD tenant ID
            client_id: Application (client) ID
            client_secret: Client secret value
            sender_email: Email address to send from (must have mailbox)
        """
        self.tenant_id = tenant_id
        self.client_id = client_id
        self.client_secret = client_secret
        self.sender_email = sender_email
        self.access_token = None
        self.token_url = f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token"
        self.graph_api_url = "https://graph.microsoft.com/v1.0"
    
    def _get_access_token(self) -> str:
        """Get access token from Microsoft Graph API"""
        try:
            data = {
                'client_id': self.client_id,
                'client_secret': self.client_secret,
                'scope': 'https://graph.microsoft.com/.default',
                'grant_type': 'client_credentials'
            }
            
            response = requests.post(self.token_url, data=data)
            response.raise_for_status()
            
            token_data = response.json()
            self.access_token = token_data['access_token']
            
            logger.info("✅ Successfully obtained access token")
            return self.access_token
            
        except Exception as e:
            logger.error(f"❌ Failed to get access token: {e}")
            raise
    
    def send_email(
        self,
        to_addresses: List[str],
        subject: str,
        body_html: str,
        cc_addresses: List[str] = None,
        importance: str = "normal"
    ) -> bool:
        """
        Send email via Microsoft Graph API
        
        Args:
            to_addresses: List of recipient email addresses
            subject: Email subject
            body_html: Email body in HTML format
            cc_addresses: Optional CC recipients
            importance: "low", "normal", or "high"
        
        Returns:
            bool: True if email sent successfully
        """
        try:
            # Get fresh token
            if not self.access_token:
                self._get_access_token()
            
            # Prepare email message
            message = {
                "message": {
                    "subject": subject,
                    "body": {
                        "contentType": "HTML",
                        "content": body_html
                    },
                    "toRecipients": [
                        {"emailAddress": {"address": addr}} for addr in to_addresses
                    ],
                    "importance": importance
                }
            }
            
            # Add CC if provided
            if cc_addresses:
                message["message"]["ccRecipients"] = [
                    {"emailAddress": {"address": addr}} for addr in cc_addresses
                ]
            
            # Send email
            headers = {
                'Authorization': f'Bearer {self.access_token}',
                'Content-Type': 'application/json'
            }
            
            url = f"{self.graph_api_url}/users/{self.sender_email}/sendMail"
            response = requests.post(url, json=message, headers=headers)
            
            if response.status_code == 202:
                logger.info(f"✅ Email sent successfully to {', '.join(to_addresses)}")
                return True
            else:
                logger.error(f"❌ Failed to send email: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            logger.error(f"❌ Error sending email: {e}")
            return False
    
    def send_alert_email(
        self,
        alert_name: str,
        metric: str,
        current_value: float,
        threshold: float,
        operator: str,
        severity: str,
        timestamp: str,
        recipients: List[str],
        dashboard_url: str = None
    ) -> bool:
        """
        Send formatted alert notification email
        
        Args:
            alert_name: Name of the alert
            metric: Metric that triggered the alert
            current_value: Current metric value
            threshold: Alert threshold value
            operator: Comparison operator (>, <, >=, <=, ==)
            severity: Alert severity (critical, warning, info)
            timestamp: Alert timestamp
            recipients: List of email recipients
            dashboard_url: Optional URL to dashboard
        
        Returns:
            bool: True if sent successfully
        """
        # Determine importance and emoji based on severity
        severity_config = {
            "critical": {"importance": "high", "emoji": "🔴", "color": "#dc3545"},
            "warning": {"importance": "normal", "emoji": "⚠️", "color": "#ffc107"},
            "info": {"importance": "normal", "emoji": "ℹ️", "color": "#17a2b8"}
        }
        
        config = severity_config.get(severity.lower(), severity_config["warning"])
        
        # Build HTML email body
        html_body = f"""
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; }}
                .alert-box {{
                    background-color: #f8f9fa;
                    border-left: 4px solid {config['color']};
                    padding: 20px;
                    margin: 20px 0;
                }}
                .alert-header {{
                    font-size: 24px;
                    font-weight: bold;
                    color: {config['color']};
                    margin-bottom: 15px;
                }}
                .alert-detail {{
                    margin: 10px 0;
                    font-size: 14px;
                }}
                .alert-label {{
                    font-weight: bold;
                    color: #495057;
                }}
                .alert-value {{
                    color: {config['color']};
                    font-weight: bold;
                    font-size: 18px;
                }}
                .button {{
                    display: inline-block;
                    padding: 10px 20px;
                    background-color: #007bff;
                    color: white;
                    text-decoration: none;
                    border-radius: 5px;
                    margin-top: 15px;
                }}
            </style>
        </head>
        <body>
            <div class="alert-box">
                <div class="alert-header">
                    {config['emoji']} {severity.upper()} Alert: {alert_name}
                </div>
                
                <div class="alert-detail">
                    <span class="alert-label">Metric:</span> {metric}
                </div>
                
                <div class="alert-detail">
                    <span class="alert-label">Current Value:</span> 
                    <span class="alert-value">{current_value:.4f}</span>
                </div>
                
                <div class="alert-detail">
                    <span class="alert-label">Threshold:</span> {operator} {threshold}
                </div>
                
                <div class="alert-detail">
                    <span class="alert-label">Timestamp:</span> {timestamp}
                </div>
                
                {f'<a href="{dashboard_url}" class="button">View Dashboard</a>' if dashboard_url else ''}
            </div>
            
            <p style="color: #6c757d; font-size: 12px;">
                This is an automated alert from MCP Query Service.
            </p>
        </body>
        </html>
        """
        
        subject = f"{config['emoji']} [{severity.upper()}] Alert: {alert_name}"
        
        return self.send_email(
            to_addresses=recipients,
            subject=subject,
            body_html=html_body,
            importance=config['importance']
        )


# Example usage
if __name__ == "__main__":
    # Load from environment variables
    email_service = OutlookEmailService(
        tenant_id=os.getenv("AZURE_TENANT_ID"),
        client_id=os.getenv("AZURE_CLIENT_ID"),
        client_secret=os.getenv("AZURE_CLIENT_SECRET"),
        sender_email=os.getenv("SENDER_EMAIL")
    )
    
    # Send test alert
    email_service.send_alert_email(
        alert_name="High CPU Usage Alert",
        metric="instance:node_cpu_utilisation:rate5m",
        current_value=0.4758,
        threshold=0.39,
        operator=">",
        severity="warning",
        timestamp="2025-11-14T03:08:05",
        recipients=["your-email@example.com"],
        dashboard_url="http://10.7.254.20:30082/alerts"
    )
