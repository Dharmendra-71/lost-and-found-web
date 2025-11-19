# Lost & Found Image Matcher (Flask + FAISS)

Production-ready starter with:
- Flask API
- ResNet50 visual embeddings (torchvision)
- FAISS similarity search
- SQLite via SQLAlchemy
- File uploads
- Optional Twilio SMS notifications

## Quickstart

```bash
python -m venv .venv && source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
cp .env.example .env  # then edit as needed
python app.py
```

API runs at `http://localhost:5173` by default (change port in `app.py`).

### Endpoints

- `GET /health`
- `POST /api/items` (multipart/form-data)
  - fields: `title` (required), `description?`, `owner_name?`, `contact?`
  - files: `images[]` (one or more)
- `POST /api/search?k=5` (multipart/form-data)
  - file: `image`
- `POST /api/notify` (application/json)
  - body: `{ "to": "+91XXXXXXXXXX", "message": "text" }`

### Notes

- Embeddings use ResNet50 (pretrained) with global average pooling and L2 normalization.
- FAISS index is persisted under `./data/index`.
- Uploads are saved to `./data/uploads`.
- To rebuild the index from DB: `python scripts/bootstrap_index.py`.

### Messaging

For SMS/WhatsApp, Twilio provides reliable delivery and webhooks.
Set `TWILIO_*` in `.env`. If you prefer email, integrate with SendGrid in `messaging.py`.

### Security

- Restrict `CORS_ORIGINS` in `.env`
- Validate file size limits via reverse proxy or Flask config.
- Serve uploads behind auth in production or move to object storage (S3/GCS) with signed URLs.
