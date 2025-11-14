"""
Gmail SMTP Email Service for Alert Notifications
Simple email sending using Gmail's SMTP server
"""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List
import logging
import threading

logger = logging.getLogger(__name__)


class GmailEmailService:
    def __init__(self, sender_email: str, app_password: str = None, smtp_server: str = None, smtp_port: int = None):
        """
        Initialize SMTP email client
        
        Args:
            sender_email: Your email address (e.g., alerts@gmail.com)
            app_password: Email password or Gmail App Password (optional for local relay)
            smtp_server: SMTP server hostname (default: smtp.gmail.com)
            smtp_port: SMTP port (default: 587 for Gmail, 25 for local relay)
        """
        self.sender_email = sender_email
        self.app_password = app_password
        self.smtp_server = smtp_server or "smtp.gmail.com"
        self.smtp_port = smtp_port or 587
        self.use_auth = app_password is not None
    
    def send_email(
        self,
        to_addresses: List[str],
        subject: str,
        body_html: str
    ) -> bool:
        """
        Send email via Gmail SMTP
        
        Args:
            to_addresses: List of recipient email addresses
            subject: Email subject
            body_html: Email body in HTML format
        
        Returns:
            bool: True if email sent successfully
        """
        try:
            logger.info(f"📧 Starting email send to {len(to_addresses)} recipient(s): {to_addresses}")
            
            # Create message
            message = MIMEMultipart('alternative')
            message['From'] = self.sender_email
            message['To'] = ', '.join(to_addresses)
            message['Subject'] = subject
            logger.info(f"📝 Email message created - From: {self.sender_email}, Subject: {subject}")
            
            # Attach HTML body
            html_part = MIMEText(body_html, 'html')
            message.attach(html_part)
            logger.info(f"📄 HTML body attached to message")
            
            # Connect to SMTP server with timeout
            logger.info(f"🔌 Connecting to {self.smtp_server}:{self.smtp_port} (timeout: 10s)...")
            with smtplib.SMTP(self.smtp_server, self.smtp_port, timeout=10) as server:
                # Only use TLS and auth for external SMTP (Gmail)
                if self.use_auth and self.smtp_port != 25:
                    logger.info(f"🔐 Starting TLS...")
                    server.starttls()  # Secure connection
                    logger.info(f"🔑 Logging in as {self.sender_email}...")
                    server.login(self.sender_email, self.app_password)
                else:
                    logger.info(f"📧 Using local relay (no auth required)")
                    
                logger.info(f"📤 Sending message...")
                server.send_message(message)
            
            logger.info(f"✅ Email sent successfully to {', '.join(to_addresses)}")
            return True
            
        except smtplib.SMTPAuthenticationError as e:
            logger.error(f"❌ SMTP Authentication Error: {e} - Check Gmail app password!")
            return False
        except smtplib.SMTPException as e:
            logger.error(f"❌ SMTP Error: {e}")
            return False
        except Exception as e:
            logger.error(f"❌ Error sending email: {e}", exc_info=True)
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
        # Determine emoji and color based on severity
        severity_config = {
            "critical": {"emoji": "🔴", "color": "#dc3545"},
            "warning": {"emoji": "⚠️", "color": "#ffc107"},
            "info": {"emoji": "ℹ️", "color": "#17a2b8"}
        }
        
        config = severity_config.get(severity.lower(), severity_config["warning"])
        
        # Build HTML email body
        html_body = f"""
        <html>
        <head>
            <style>
                body {{ 
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 600px;
                    margin: 0 auto;
                }}
                .alert-box {{
                    background-color: #f8f9fa;
                    border-left: 5px solid {config['color']};
                    border-radius: 4px;
                    padding: 20px;
                    margin: 20px 0;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                }}
                .alert-header {{
                    font-size: 24px;
                    font-weight: bold;
                    color: {config['color']};
                    margin-bottom: 20px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid #dee2e6;
                }}
                .alert-detail {{
                    margin: 12px 0;
                    font-size: 15px;
                    display: flex;
                    justify-content: space-between;
                    padding: 8px 0;
                }}
                .alert-label {{
                    font-weight: 600;
                    color: #495057;
                    width: 40%;
                }}
                .alert-value {{
                    color: {config['color']};
                    font-weight: bold;
                    font-size: 18px;
                    width: 60%;
                    text-align: right;
                }}
                .metric-value {{
                    font-family: 'Courier New', monospace;
                    background-color: #e9ecef;
                    padding: 2px 6px;
                    border-radius: 3px;
                }}
                .button {{
                    display: inline-block;
                    padding: 12px 24px;
                    background-color: #007bff;
                    color: white !important;
                    text-decoration: none;
                    border-radius: 5px;
                    margin-top: 20px;
                    font-weight: 600;
                }}
                .button:hover {{
                    background-color: #0056b3;
                }}
                .footer {{
                    color: #6c757d;
                    font-size: 12px;
                    margin-top: 30px;
                    padding-top: 20px;
                    border-top: 1px solid #dee2e6;
                    text-align: center;
                }}
            </style>
        </head>
        <body>
            <div class="alert-box">
                <div class="alert-header">
                    {config['emoji']} {severity.upper()} Alert Triggered
                </div>
                
                <h3 style="margin: 0 0 20px 0; color: #212529;">{alert_name}</h3>
                
                <div class="alert-detail">
                    <span class="alert-label">📊 Metric:</span>
                    <span class="metric-value">{metric}</span>
                </div>
                
                <div class="alert-detail">
                    <span class="alert-label">📈 Current Value:</span>
                    <span class="alert-value">{current_value:.4f}</span>
                </div>
                
                <div class="alert-detail">
                    <span class="alert-label">🎯 Threshold:</span>
                    <span style="font-weight: 600;">{operator} {threshold}</span>
                </div>
                
                <div class="alert-detail">
                    <span class="alert-label">🕐 Timestamp:</span>
                    <span>{timestamp}</span>
                </div>
                
                {f'<div style="text-align: center;"><a href="{dashboard_url}" class="button">📊 View Dashboard</a></div>' if dashboard_url else ''}
            </div>
            
            <div class="footer">
                <p>This is an automated alert from <strong>MCP Query Service</strong></p>
                <p>Platform Services Monitoring • http://10.7.254.20:30082</p>
            </div>
        </body>
        </html>
        """
        
        subject = f"{config['emoji']} [{severity.upper()}] {alert_name}"
        
        return self.send_email(
            to_addresses=recipients,
            subject=subject,
            body_html=html_body
        )


# Test function
if __name__ == "__main__":
    import os
    
    # Test with your Gmail credentials
    email_service = GmailEmailService(
        sender_email=os.getenv("GMAIL_ADDRESS", "your-email@gmail.com"),
        app_password=os.getenv("GMAIL_APP_PASSWORD", "your-16-char-password")
    )
    
    # Send test alert
    success = email_service.send_alert_email(
        alert_name="High CPU Usage Alert",
        metric="instance:node_cpu_utilisation:rate5m",
        current_value=0.7089,
        threshold=0.39,
        operator=">",
        severity="warning",
        timestamp="2025-11-14T10:30:00",
        recipients=["recipient@gmail.com"],
        dashboard_url="http://10.7.254.20:30082/alerts"
    )
    
    print(f"Email sent: {success}")
