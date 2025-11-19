"""
Enhanced notification service with multiple channels and smart matching alerts.
"""

import os
import json
from datetime import datetime, timedelta
from typing import List, Dict, Optional
from dataclasses import dataclass
try:
    from messaging import Messenger
except ImportError:
    from .messaging import Messenger
try:
    from db import SessionLocal, Item
except ImportError:
    from .db import SessionLocal, Item
import smtplib
from email.message import EmailMessage
import ssl

@dataclass
class MatchNotification:
    """Data structure for match notifications."""
    lost_item_id: int
    found_item_id: int
    similarity_score: float
    lost_item_title: str
    found_item_title: str
    owner_contact: Optional[str]
    finder_contact: Optional[str]
    match_timestamp: datetime

class NotificationService:
    """
    Enhanced notification service for Lost & Found matches.
    Handles SMS, email, and in-app notifications.
    """
    
    def __init__(self):
        self.messenger = Messenger()
        self.notification_log = []
        
    def notify_match_found(self, match: MatchNotification) -> Dict[str, bool]:
        """
        Send notifications when a potential match is found.
        
        Args:
            match: MatchNotification object with match details
            
        Returns:
            Dict with notification status for each channel
        """
        results = {
            'sms_owner': False,
            'sms_finder': False,
            'email_owner': False,
            'email_finder': False
        }
        
        # Generate notification messages
        owner_message = self._generate_owner_message(match)
        finder_message = self._generate_finder_message(match)
        
        # Send SMS to item owner
        if match.owner_contact and self._is_phone_number(match.owner_contact):
            try:
                self.messenger.send_sms(match.owner_contact, owner_message)
                results['sms_owner'] = True
                print(f"SMS sent to owner: {match.owner_contact}")
            except Exception as e:
                print(f"Failed to send SMS to owner: {e}")
        # Send Email to owner if contact looks like an email
        elif match.owner_contact and self._is_email(match.owner_contact):
            try:
                self._send_email(match.owner_contact, f"Possible match for your lost item: {match.lost_item_title}", owner_message)
                results['email_owner'] = True
                print(f"Email sent to owner: {match.owner_contact}")
            except Exception as e:
                print(f"Failed to send email to owner: {e}")
        
        # Send SMS to finder
        if match.finder_contact and self._is_phone_number(match.finder_contact):
            try:
                self.messenger.send_sms(match.finder_contact, finder_message)
                results['sms_finder'] = True
                print(f"SMS sent to finder: {match.finder_contact}")
            except Exception as e:
                print(f"Failed to send SMS to finder: {e}")
        # Send Email to finder if contact looks like an email
        elif match.finder_contact and self._is_email(match.finder_contact):
            try:
                self._send_email(match.finder_contact, f"Match found for item you reported: {match.found_item_title}", finder_message)
                results['email_finder'] = True
                print(f"Email sent to finder: {match.finder_contact}")
            except Exception as e:
                print(f"Failed to send email to finder: {e}")
        
        # Log notification
        self._log_notification(match, results)
        
        return results
    
    def _generate_owner_message(self, match: MatchNotification) -> str:
        """Generate notification message for item owner."""
        return f"""
🔍 LOST ITEM MATCH FOUND!

Your lost item "{match.lost_item_title}" may have been found!

Match Details:
• Found Item: {match.found_item_title}
• Similarity: {match.similarity_score:.0f}%
• Matched: {match.match_timestamp.strftime('%Y-%m-%d %H:%M')}

Please check the Lost & Found portal to verify this match and get contact information.

Lost & Found Image Matcher
        """.strip()
    
    def _generate_finder_message(self, match: MatchNotification) -> str:
        """Generate notification message for item finder."""
        return f"""
✅ MATCH UPDATE

The item you found "{match.found_item_title}" has been matched with a lost item report!

Match Details:
• Lost Item: {match.lost_item_title}
• Similarity: {match.similarity_score:.0f}%
• Matched: {match.match_timestamp.strftime('%Y-%m-%d %H:%M')}

The owner has been notified. Thank you for being a good Samaritan!

Lost & Found Image Matcher
        """.strip()
    
    def _is_phone_number(self, contact: str) -> bool:
        """Check if contact string looks like a phone number."""
        # Simple validation - starts with + and contains only digits, spaces, hyphens
        import re
        pattern = r'^\+?[\d\s\-\(\)]{10,}$'
        return bool(re.match(pattern, contact.strip()))

    def _is_email(self, contact: str) -> bool:
        """Basic check whether a contact looks like an email address."""
        if not contact:
            return False
        contact = contact.strip()
        import re
        # very small validation
        return bool(re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", contact))

    def _send_email(self, to_email: str, subject: str, body: str):
        """Send an email using SMTP. Configure via env vars:
        EMAIL_SMTP_HOST, EMAIL_SMTP_PORT, EMAIL_USERNAME, EMAIL_PASSWORD, EMAIL_FROM
        """
        host = os.getenv('EMAIL_SMTP_HOST')
        port = int(os.getenv('EMAIL_SMTP_PORT', '587'))
        username = os.getenv('EMAIL_USERNAME')
        password = os.getenv('EMAIL_PASSWORD')
        from_addr = os.getenv('EMAIL_FROM', username)

        if not host or not username or not password:
            raise RuntimeError('SMTP email not configured (EMAIL_SMTP_HOST/EMAIL_USERNAME/EMAIL_PASSWORD)')

        msg = EmailMessage()
        msg['Subject'] = subject
        msg['From'] = from_addr
        msg['To'] = to_email
        msg.set_content(body)

        # Use TLS on port 587 or SSL on 465
        if port == 465:
            context = ssl.create_default_context()
            with smtplib.SMTP_SSL(host, port, context=context) as server:
                server.login(username, password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(host, port) as server:
                server.starttls()
                server.login(username, password)
                server.send_message(msg)
    
    def _log_notification(self, match: MatchNotification, results: Dict[str, bool]):
        """Log notification attempt."""
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'match_id': f"{match.lost_item_id}-{match.found_item_id}",
            'similarity': match.similarity_score,
            'results': results
        }
        self.notification_log.append(log_entry)
        
        # Keep only last 1000 entries
        if len(self.notification_log) > 1000:
            self.notification_log = self.notification_log[-1000:]
    
    def send_admin_alert(self, message: str, alert_type: str = 'info'):
        """
        Send alert to administrators.
        
        Args:
            message: Alert message
            alert_type: Type of alert (info, warning, error)
        """
        admin_contacts = os.getenv('ADMIN_CONTACTS', '').split(',')
        admin_message = f"[{alert_type.upper()}] Lost & Found Alert\n\n{message}"
        
        for contact in admin_contacts:
            contact = contact.strip()
            if contact and self._is_phone_number(contact):
                try:
                    self.messenger.send_sms(contact, admin_message)
                    print(f"Admin alert sent to: {contact}")
                except Exception as e:
                    print(f"Failed to send admin alert to {contact}: {e}")
    
    def send_daily_summary(self):
        """Send daily summary of matches and activity."""
        session = SessionLocal()
        try:
            # Get today's statistics
            today = datetime.now().date()
            yesterday = today - timedelta(days=1)
            
            # Count items reported today
            items_today = session.query(Item).filter(
                Item.created_at >= yesterday
            ).count()
            
            # Generate summary message
            summary = f"""
📊 Daily Lost & Found Summary - {today}

Activity:
• New items reported: {items_today}
• Notifications sent: {len([log for log in self.notification_log if log['timestamp'].startswith(str(today))])}

System Status: ✅ Operational

Lost & Found Image Matcher
            """.strip()
            
            self.send_admin_alert(summary, 'info')
            
        except Exception as e:
            print(f"Error generating daily summary: {e}")
        finally:
            session.close()
    
    def get_notification_stats(self) -> Dict:
        """Get notification statistics."""
        total_notifications = len(self.notification_log)
        successful_sms = sum(1 for log in self.notification_log 
                           if log['results'].get('sms_owner') or log['results'].get('sms_finder'))
        
        return {
            'total_notifications': total_notifications,
            'successful_sms': successful_sms,
            'success_rate': successful_sms / max(total_notifications, 1) * 100
        }

# Global notification service instance
notification_service = NotificationService()