"""Alert management system"""
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime
import logging

from .database import Alert, AlertHistory
from ..clients.prometheus_client import PrometheusClient
from ..services.gmail_service import GmailEmailService
from ..config import settings

logger = logging.getLogger(__name__)


class AlertManager:
    def __init__(self, db: Session, prom_client: PrometheusClient):
        self.db = db
        self.prom_client = prom_client
        
        # Initialize email service if enabled
        self.email_service = None
        if settings.email_enabled and settings.gmail_address:
            try:
                self.email_service = GmailEmailService(
                    sender_email=settings.gmail_address,
                    app_password=settings.gmail_app_password,
                    smtp_server=settings.smtp_server,
                    smtp_port=settings.smtp_port
                )
                server_info = settings.smtp_server or "smtp.gmail.com"
                logger.info(f"✅ Email service initialized: {settings.gmail_address} via {server_info}:{settings.smtp_port}")
            except Exception as e:
                logger.error(f"❌ Failed to initialize email service: {e}")
                self.email_service = None
    
    def create_alert(
        self,
        name: str,
        metric: str,
        condition: Dict[str, Any],
        severity: str = 'warning',
        notification_channels: List[str] = None
    ) -> Dict[str, Any]:
        """Create a new alert rule
        
        Args:
            name: Alert name (unique)
            metric: PromQL query or metric name
            condition: Alert condition, e.g.:
                {"type": "threshold", "operator": ">", "value": 80}
                {"type": "anomaly", "algorithm": "isolation_forest", "sensitivity": 0.1}
            severity: critical, warning, or info
            notification_channels: List of notification targets
        """
        try:
            alert = Alert(
                name=name,
                metric=metric,
                condition=condition,
                severity=severity,
                notification_channels=notification_channels or []
            )
            
            self.db.add(alert)
            self.db.commit()
            self.db.refresh(alert)
            
            logger.info(f"✅ Created alert: {name}")
            return self._alert_to_dict(alert)
        except Exception as e:
            self.db.rollback()
            logger.error(f"❌ Create alert error: {e}")
            raise
    
    def list_alerts(
        self,
        status: str = 'all',
        severity: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """List alerts with optional filtering"""
        try:
            query = self.db.query(Alert)
            
            if status != 'all':
                query = query.filter(Alert.status == status)
            
            if severity:
                query = query.filter(Alert.severity == severity)
            
            alerts = query.order_by(Alert.created_at.desc()).all()
            return [self._alert_to_dict(a) for a in alerts]
        except Exception as e:
            logger.error(f"List alerts error: {e}")
            return []
    
    def get_alert(self, alert_id: int) -> Optional[Dict[str, Any]]:
        """Get a specific alert by ID"""
        try:
            alert = self.db.query(Alert).filter_by(id=alert_id).first()
            if alert:
                return self._alert_to_dict(alert)
            return None
        except Exception as e:
            logger.error(f"Get alert error: {e}")
            return None
    
    def update_alert(self, alert_id: int, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Update an alert"""
        try:
            alert = self.db.query(Alert).filter_by(id=alert_id).first()
            if not alert:
                return None
            
            for key, value in updates.items():
                if hasattr(alert, key):
                    setattr(alert, key, value)
            
            self.db.commit()
            self.db.refresh(alert)
            
            logger.info(f"Updated alert: {alert.name}")
            return self._alert_to_dict(alert)
        except Exception as e:
            self.db.rollback()
            logger.error(f"Update alert error: {e}")
            raise
    
    def delete_alert(self, alert_id: int) -> bool:
        """Delete an alert"""
        try:
            alert = self.db.query(Alert).filter_by(id=alert_id).first()
            if not alert:
                return False
            
            # Delete associated history
            self.db.query(AlertHistory).filter_by(alert_id=alert_id).delete()
            
            self.db.delete(alert)
            self.db.commit()
            
            logger.info(f"Deleted alert: {alert.name}")
            return True
        except Exception as e:
            self.db.rollback()
            logger.error(f"Delete alert error: {e}")
            return False
    
    async def check_alert(self, alert_id: int) -> Dict[str, Any]:
        """Check if an alert should be triggered"""
        try:
            alert = self.db.query(Alert).filter_by(id=alert_id).first()
            if not alert or alert.status == 'suppressed':
                return {"status": "skipped", "reason": "Alert not found or suppressed"}
            
            # Update last checked time
            alert.last_checked = datetime.now()
            
            # Query current value
            result = await self.prom_client.query(alert.metric)
            
            if result.get("status") != "success" or not result.get("data"):
                self.db.commit()
                return {"status": "no_data", "alert_id": alert_id}
            
            # Extract value (simplified - assumes single value result)
            current_value = None
            if isinstance(result["data"], list) and len(result["data"]) > 0:
                value_data = result["data"][0].get("value")
                if value_data and len(value_data) > 1:
                    current_value = float(value_data[1])
            
            if current_value is None:
                self.db.commit()
                return {"status": "no_value", "alert_id": alert_id}
            
            # Check condition
            condition = alert.condition
            triggered = False
            
            if condition.get("type") == "threshold":
                operator = condition.get("operator", ">")
                threshold = float(condition.get("value", 0))
                
                if operator == ">":
                    triggered = current_value > threshold
                elif operator == "<":
                    triggered = current_value < threshold
                elif operator == ">=":
                    triggered = current_value >= threshold
                elif operator == "<=":
                    triggered = current_value <= threshold
                elif operator == "==":
                    triggered = abs(current_value - threshold) < 0.001
            
            # Update alert status
            if triggered and alert.status != 'triggered':
                alert.status = 'triggered'
                alert.triggered_at = datetime.now()
                alert.trigger_count += 1
                
                # Add to history
                history = AlertHistory(
                    alert_id=alert.id,
                    alert_name=alert.name,
                    status='triggered',
                    value=current_value,
                    threshold=condition.get("value"),
                    message=f"Alert triggered: {alert.name}"
                )
                self.db.add(history)
                
                logger.warning(f"🔔 Alert triggered: {alert.name} (value: {current_value})")
                
                # Send email notification (in background to avoid blocking)
                logger.info(f"🔍 Email check - email_service: {self.email_service is not None}, notification_channels: {alert.notification_channels}")
                
                if self.email_service and alert.notification_channels:
                    logger.info(f"✅ Email service exists and notification_channels configured")
                    try:
                        # Filter valid email addresses
                        email_recipients = [
                            email for email in alert.notification_channels 
                            if '@' in email
                        ]
                        
                        logger.info(f"📧 Filtered email recipients: {email_recipients}")
                        
                        if email_recipients:
                            # Send email in background thread to avoid blocking
                            import threading
                            
                            def send_email_background():
                                try:
                                    logger.info(f"🔄 Background thread executing, calling send_alert_email()...")
                                    email_sent = self.email_service.send_alert_email(
                                        alert_name=alert.name,
                                        metric=alert.metric,
                                        current_value=current_value,
                                        threshold=condition.get("value"),
                                        operator=condition.get("operator", ">"),
                                        severity=alert.severity,
                                        timestamp=alert.triggered_at.isoformat() if alert.triggered_at else datetime.now().isoformat(),
                                        recipients=email_recipients,
                                        dashboard_url="http://10.7.254.20:30082/alerts"
                                    )
                                    
                                    if email_sent:
                                        logger.info(f"✅ Alert email sent successfully to {len(email_recipients)} recipient(s): {email_recipients}")
                                    else:
                                        logger.error(f"❌ Failed to send alert email (send_alert_email returned False)")
                                except Exception as e:
                                    logger.error(f"❌ Email notification error in background: {e}", exc_info=True)
                            
                            # Start background thread
                            logger.info(f"🚀 Starting background thread for email sending...")
                            email_thread = threading.Thread(target=send_email_background, daemon=True)
                            email_thread.start()
                            logger.info(f"📧 Background thread started! Sending alert email to {len(email_recipients)} recipient(s)...")
                        else:
                            logger.warning(f"⚠️ No valid email recipients found after filtering")
                            
                    except Exception as e:
                        logger.error(f"❌ Email notification error: {e}", exc_info=True)
                else:
                    if not self.email_service:
                        logger.warning(f"⚠️ Email service not initialized")
                    if not alert.notification_channels:
                        logger.warning(f"⚠️ No notification channels configured for alert")
            
            elif not triggered and alert.status == 'triggered':
                alert.status = 'resolved'
                alert.resolved_at = datetime.now()
                
                # Add to history
                history = AlertHistory(
                    alert_id=alert.id,
                    alert_name=alert.name,
                    status='resolved',
                    value=current_value,
                    threshold=condition.get("value"),
                    message=f"Alert resolved: {alert.name}"
                )
                self.db.add(history)
                
                logger.info(f"✅ Alert resolved: {alert.name}")
            
            self.db.commit()
            
            return {
                "status": "checked",
                "alert_id": alert_id,
                "alert_name": alert.name,
                "current_value": current_value,
                "triggered": triggered,
                "alert_status": alert.status
            }
        except Exception as e:
            self.db.rollback()
            logger.error(f"Check alert error: {e}")
            return {"status": "error", "error": str(e)}
    
    def get_alert_history(
        self,
        alert_id: Optional[int] = None,
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """Get alert history"""
        try:
            query = self.db.query(AlertHistory)
            
            if alert_id:
                query = query.filter(AlertHistory.alert_id == alert_id)
            
            history = query.order_by(AlertHistory.timestamp.desc()).limit(limit).all()
            
            return [
                {
                    "id": h.id,
                    "alert_id": h.alert_id,
                    "alert_name": h.alert_name,
                    "status": h.status,
                    "value": h.value,
                    "threshold": h.threshold,
                    "message": h.message,
                    "timestamp": h.timestamp.isoformat() if h.timestamp else None
                }
                for h in history
            ]
        except Exception as e:
            logger.error(f"Get history error: {e}")
            return []
    
    def _alert_to_dict(self, alert: Alert) -> Dict[str, Any]:
        """Convert Alert model to dictionary"""
        return {
            "id": alert.id,
            "name": alert.name,
            "metric": alert.metric,
            "condition": alert.condition,
            "severity": alert.severity,
            "status": alert.status,
            "notification_channels": alert.notification_channels,
            "created_at": alert.created_at.isoformat() if alert.created_at else None,
            "triggered_at": alert.triggered_at.isoformat() if alert.triggered_at else None,
            "resolved_at": alert.resolved_at.isoformat() if alert.resolved_at else None,
            "last_checked": alert.last_checked.isoformat() if alert.last_checked else None,
            "trigger_count": alert.trigger_count,
            "extra_data": alert.extra_data
        }
