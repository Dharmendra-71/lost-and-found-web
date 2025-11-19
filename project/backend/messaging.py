import os
from twilio.rest import Client

class Messenger:
    def __init__(self):
        self.sid = os.getenv("TWILIO_ACCOUNT_SID")
        self.token = os.getenv("TWILIO_AUTH_TOKEN")
        self.from_number = os.getenv("TWILIO_FROM_NUMBER")
        self.client = None
        if self.sid and self.token:
            self.client = Client(self.sid, self.token)

    def send_sms(self, to: str, body: str) -> dict:
        if not self.client or not self.from_number:
            raise RuntimeError("Twilio not configured. Set TWILIO_* env vars.")
        msg = self.client.messages.create(to=to, from_=self.from_number, body=body)
        return {"sid": msg.sid, "status": msg.status}
