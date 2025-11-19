"""Demo script to create two items and trigger notifications.

This script:
- Creates two items in the database (a lost item and a found item)
- Adds small placeholder images to `./data/uploads` (so image paths exist)
- Constructs a MatchNotification and calls `notification_service.notify_match_found`
- Tests email sending via SMTP (requires EMAIL_* env vars configured in .env)

Run from the repo root (or from backend/) with the virtualenv active:

python backend/scripts/demo_trigger_notifications.py

Setup (for email testing):
1. Create a .env file in project/backend/ with:
   EMAIL_SMTP_HOST=smtp.gmail.com
   EMAIL_SMTP_PORT=587
   EMAIL_USERNAME=your.email@gmail.com
   EMAIL_PASSWORD=your_16char_app_password
   EMAIL_FROM=Lost & Found <your.email@gmail.com>

2. For Gmail, generate an app password: https://myaccount.google.com/apppasswords

Notes:
- If EMAIL or Twilio credentials are not configured, the script will catch and print errors.
"""

import os
import sys
from PIL import Image
from datetime import datetime

# Load .env vars if present
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from backend.db import SessionLocal, init_db, Item, ItemImage
from backend.notification_service import MatchNotification, notification_service

# Ensure DB/tables exist
init_db()

UPLOAD_DIR = os.getenv('UPLOAD_DIR', './data/uploads')
os.makedirs(UPLOAD_DIR, exist_ok=True)

# helper to create a tiny placeholder image and return path
def _create_placeholder_image(filename: str, color=(200, 50, 50)) -> str:
    path = os.path.join(UPLOAD_DIR, filename)
    img = Image.new('RGB', (128, 128), color=color)
    img.save(path, format='PNG')
    return path


def check_email_config():
    """Check if SMTP email is configured."""
    required = ['EMAIL_SMTP_HOST', 'EMAIL_USERNAME', 'EMAIL_PASSWORD']
    missing = [v for v in required if not os.getenv(v)]
    
    if missing:
        print(f"\n⚠️  Email NOT configured. Missing: {', '.join(missing)}")
        print("   To test email: set up EMAIL_* env vars in .env file")
        return False
    
    print("\n✅ Email config detected:")
    print(f"   SMTP: {os.getenv('EMAIL_SMTP_HOST')}:{os.getenv('EMAIL_SMTP_PORT', '587')}")
    print(f"   From: {os.getenv('EMAIL_FROM')}")
    return True


def main():
    print("🚀 Lost & Found Demo - Notification Test\n")
    
    # Check email config
    email_configured = check_email_config()
    
    session = SessionLocal()
    try:
        # Create lost item (owner)
        lost = Item(title='Blue Backpack - LOST', description='Blue backpack with stickers', owner_name='Alice', contact='alice@example.com')
        session.add(lost)
        session.flush()

        lost_img_path = _create_placeholder_image(f'lost_{lost.id}.png')
        session.add(ItemImage(item_id=lost.id, file_path=lost_img_path))

        # Create found item (finder)
        found = Item(title='Blue Backpack - FOUND', description='Found blue backpack near library', owner_name='Bob', contact='bob@example.com')
        session.add(found)
        session.flush()

        found_img_path = _create_placeholder_image(f'found_{found.id}.png', color=(50, 50, 200))
        session.add(ItemImage(item_id=found.id, file_path=found_img_path))

        session.commit()

        print(f"\n✅ Created items:")
        print(f"   Lost item id={lost.id} owned by {lost.owner_name} ({lost.contact})")
        print(f"   Found item id={found.id} found by {found.owner_name} ({found.contact})")

        # Build a MatchNotification with high similarity to force notification
        notif = MatchNotification(
            lost_item_id=lost.id,
            found_item_id=found.id,
            similarity_score=95.0,
            lost_item_title=lost.title,
            found_item_title=found.title,
            owner_contact=lost.contact,
            finder_contact=found.contact,
            match_timestamp=datetime.now()
        )

        print("\n📧 Triggering notifications (email)...")
        try:
            results = notification_service.notify_match_found(notif)
            print(f"\n📋 Notification results:")
            for key, val in results.items():
                status = "✅ sent" if val else "❌ skipped"
                print(f"   {key}: {status}")
            
            if email_configured and any([results.get('email_owner'), results.get('email_finder')]):
                print("\n✅ Emails sent successfully!")
            elif email_configured:
                print("\n⚠️  Email config present but no emails sent (check contact format)")
            else:
                print("\n✅ Demo completed (email skipped - not configured)")
                
        except Exception as e:
            print(f"❌ Notification error: {e}")
            if email_configured:
                print("   Check .env credentials and email configuration")
            else:
                print("   (This is expected if SMTP not configured)")

    finally:
        session.close()


if __name__ == '__main__':
    main()
