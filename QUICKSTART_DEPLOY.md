# Deploy to Firebase Hosting + Cloud Run (Manual Steps)

## Prerequisites
- Google Cloud project with billing enabled
- `gcloud` CLI installed and authenticated
- `firebase-tools` installed (`npm install -g firebase-tools`)
- Billing enabled on GCP project

## Step-by-Step Deploy

### 1. Set your project details (edit these values)
```powershell
$PROJECT_ID = "your-gcp-project-id"           # Replace with your GCP project ID
$REGION = "us-central1"                        # Or your preferred region
$BUCKET_NAME = "lostfound-uploads-prod-$PROJECT_ID"
$SERVICE_NAME = "lostfound-backend"
$SA_EMAIL = "${SERVICE_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
```

### 2. Create GCS bucket for uploads
```powershell
gsutil mb -c STANDARD -l $REGION "gs://$BUCKET_NAME"
```

### 3. Create service account and grant permissions
```powershell
gcloud iam service-accounts create $SERVICE_NAME `
  --display-name="Lost & Found Backend"

gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/storage.objectAdmin"
```

### 4. Build and push backend Docker image
```powershell
gcloud builds submit --tag "gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest" backend
```
This will take 5-10 minutes (installs PyTorch, FAISS, etc.)

### 5. Deploy backend to Cloud Run
```powershell
gcloud run deploy $SERVICE_NAME `
  --image "gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest" `
  --platform managed `
  --region $REGION `
  --service-account $SA_EMAIL `
  --allow-unauthenticated `
  --set-env-vars "GCS_BUCKET=${BUCKET_NAME},USE_SIGNED_URLS=true,SIGNED_URL_EXPIRY=3600" `
  --memory 2Gi `
  --timeout 60
```
Backend URL will be printed (e.g., `https://lostfound-backend-xxx.run.app`)

### 6. Deploy frontend to Firebase Hosting
```powershell
# Login to Firebase (first time only)
firebase login

# Initialize Firebase (first time only)
firebase init hosting
# Select your project, set public dir to "dist", SPA = Yes

# Deploy
firebase deploy --only hosting
```
Frontend URL will be printed

### 7. Test the app
- Visit the Firebase Hosting URL
- Upload an image
- Search for similar items
- Check that images load from signed URLs

## Done!
Your Lost & Found app is now live on Firebase Hosting + Cloud Run with:
- ✅ Frontend on Firebase Hosting
- ✅ Backend on Cloud Run
- ✅ Uploads stored in GCS with signed URLs
- ✅ SMS notifications via Twilio (optional, set env vars)

## Troubleshooting
- **"gcloud not found"**: Install from https://cloud.google.com/sdk/docs/install
- **"Bucket already exists"**: Use a different bucket name
- **Cloud Build timeout**: Increase timeout or try again
- **Backend not responding**: Check Cloud Run logs with `gcloud run logs read $SERVICE_NAME --region=$REGION`

See `README_FIREBASE.md` for more details.
