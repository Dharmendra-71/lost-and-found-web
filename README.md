# Lost & Found App

A web app for finding and returning lost items using AI-powered image matching and SMS notifications.

## Features

- 📸 **Image Upload**: Upload photos of lost or found items
- 🔍 **Smart Matching**: Uses ResNet50 embeddings + FAISS for fast similarity search
- 📱 **SMS Notifications**: Get notified via Twilio when matches are found
- 🔒 **Secure Cloud Storage**: Files stored in Google Cloud Storage with signed URLs
- 🚀 **Fully Deployed**: Frontend on Firebase Hosting, backend on Cloud Run
- 💾 **Durable Indexing**: Automatic retry queue for failed FAISS index additions

## Tech Stack

**Frontend:**
- React + TypeScript
- Vite (build tool)
- TailwindCSS (styling)
- Firebase Hosting (deployment)

**Backend:**
- Python 3.11 + Flask
- PyTorch (ResNet50 embeddings)
- FAISS (vector similarity search)
- SQLAlchemy (database)
- Google Cloud Storage (file uploads)
- Cloud Run (deployment)

**Infrastructure:**
- Google Cloud Platform (GCP)
- Firebase Hosting + Cloud Run
- Google Cloud Storage (GCS)
- Secret Manager (credentials)

## Quick Start (Local Development)

### Prerequisites
- Python 3.11+
- Node.js 18+
- Virtual environment (optional but recommended)

### Backend Setup

```powershell
# Create virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install dependencies
cd backend
pip install -r requirements.txt

# Create data directories
mkdir -p ../data/uploads
mkdir -p ../data/index

# Run Flask server
python app.py
```

Server will start at `http://localhost:5000`

### Frontend Setup

```powershell
# Install dependencies
cd project
npm install --legacy-peer-deps

# Start dev server (proxies /api to backend)
npm run dev
```

Frontend will start at `http://localhost:5173`

### Test the App

1. Open http://localhost:5173
2. Upload an image of a lost item
3. Upload another image of a found item
4. Search for matches
5. Images should be displayed and matched based on similarity

## Deployment to Firebase + Cloud Run

**One-time setup:**
1. Install `gcloud` CLI: https://cloud.google.com/sdk/docs/install
2. Install Firebase CLI: `npm install -g firebase-tools`
3. Create a GCP project with billing enabled

**Deploy (5 steps):**
```powershell
# Set your GCP project ID
$PROJECT_ID = "your-gcp-project-id"
$REGION = "us-central1"

# Frontend: Build and deploy to Firebase Hosting
cd project
npm install --legacy-peer-deps
npm run build
firebase login
firebase deploy --only hosting

# Backend: Create bucket, service account, and deploy to Cloud Run
$BUCKET_NAME = "lostfound-uploads-prod-${PROJECT_ID}"
gsutil mb -c STANDARD -l $REGION "gs://$BUCKET_NAME"

gcloud iam service-accounts create lostfound-backend --display-name="Backend"
$SA_EMAIL = "lostfound-backend@${PROJECT_ID}.iam.gserviceaccount.com"
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/storage.objectAdmin"

gcloud builds submit --tag "gcr.io/${PROJECT_ID}/lostfound-backend:latest" backend
gcloud run deploy lostfound-backend `
  --image "gcr.io/${PROJECT_ID}/lostfound-backend:latest" `
  --region $REGION `
  --service-account $SA_EMAIL `
  --allow-unauthenticated `
  --set-env-vars "GCS_BUCKET=${BUCKET_NAME},USE_SIGNED_URLS=true"
```

See `README_FIREBASE.md` and `QUICKSTART_DEPLOY.md` for detailed deployment instructions.

## Configuration

### Backend Environment Variables

- `GCS_BUCKET`: Google Cloud Storage bucket for uploads (e.g., `lostfound-uploads-prod-PROJECT`)
- `USE_SIGNED_URLS`: Generate temporary signed URLs for private buckets (`true` or `false`)
- `SIGNED_URL_EXPIRY`: Signed URL lifetime in seconds (default: 3600)
- `MAX_FILE_SIZE`: Max upload size in bytes (default: 5 MiB)
- `MATCH_NOTIFY_PERCENT`: Similarity threshold for notifications (0-100, default: 70)
- `MATCH_NOTIFY_K`: Number of top candidates to check (default: 5)
- `TWILIO_ACCOUNT_SID`: Twilio account SID (for SMS)
- `TWILIO_AUTH_TOKEN`: Twilio auth token
- `TWILIO_FROM_NUMBER`: Twilio phone number

Copy `backend/.env.example` to `backend/.env` and fill in values.

### Local GCS Setup (Optional)

To test GCS locally:
1. Create a service account in GCP
2. Download the key JSON file
3. Set `GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json`
4. Set `GCS_BUCKET=your-bucket-name`

## API Endpoints

- `POST /api/items` - Create a new item with images
- `GET /api/items` - List all items
- `POST /api/search` - Search for similar items by image
- `POST /api/notify` - Send SMS notification
- `GET /health` - Health check

See `backend/app.py` for detailed API documentation.

## Project Structure

```
project/
├── src/                    # Frontend React app
│   ├── pages/             # Page components
│   ├── components/        # Reusable components
│   ├── utils/             # API helpers
│   └── App.tsx            # Main app component
├── dist/                  # Built frontend (production)
├── backend/               # Flask backend
│   ├── app.py            # Main Flask app and routes
│   ├── db.py             # SQLAlchemy models
│   ├── indexer.py        # FAISS index wrapper
│   ├── models/
│   │   └── embedder.py   # ResNet50 embeddings
│   ├── utils.py          # Upload and GCS helpers
│   ├── Dockerfile        # Backend Docker image
│   └── requirements.txt   # Python dependencies
├── data/                  # Local storage (not committed)
│   ├── uploads/          # Uploaded images
│   ├── index/            # FAISS index files
│   └── lostfound.db      # SQLite database
├── firebase.json          # Firebase Hosting config
└── README_FIREBASE.md     # Deployment guide
```

## Database

SQLite database at `./data/lostfound.db` with tables:
- `item` - Lost/found items
- `item_image` - Associated images
- `index_job` - Retry queue for FAISS index additions

## Troubleshooting

### Backend won't start
- Check that `./data` directory exists: `mkdir -p data/uploads data/index`
- Check Python version: `python --version` (should be 3.11+)
- Check dependencies installed: `pip list | grep -i flask`

### Frontend build fails
- Use `--legacy-peer-deps` flag: `npm install --legacy-peer-deps`
- Clear cache: `npm cache clean --force`

### Images not uploading to GCS
- Check `GCS_BUCKET` env var is set
- Check service account has `roles/storage.objectAdmin`
- Check credentials file at `GOOGLE_APPLICATION_CREDENTIALS` path (if set)

### Cloud Run deployment fails
- Check project billing is enabled
- Check `gcloud` is authenticated: `gcloud auth login`
- Check project ID: `gcloud config get-value project`
- Review build logs: `gcloud builds log [BUILD_ID]`

## Contributing

See `CONTRIBUTING.md` for guidelines.

## License

MIT License - see LICENSE file

## Support

- Deployment help: See `README_FIREBASE.md`
- Quick start: See `QUICKSTART_DEPLOY.md`
- Backend docs: See `backend/README.md`
