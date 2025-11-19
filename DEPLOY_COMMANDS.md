# Deployment Commands (Copy & Paste)

## Step 1: Set Your Project Info

Edit these values and run:

```powershell
$PROJECT_ID = "YOUR_GCP_PROJECT_ID"
$REGION = "us-central1"
$SERVICE_NAME = "lostfound-backend"
$BUCKET_NAME = "lostfound-uploads-prod-${PROJECT_ID}"
$SA_EMAIL = "${SERVICE_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

# Verify project is set
gcloud config set project $PROJECT_ID
gcloud config get-value project
```

## Step 2: Create GCS Bucket

```powershell
gsutil mb -c STANDARD -l $REGION "gs://$BUCKET_NAME"
gsutil ls  # Verify bucket created
```

## Step 3: Create Service Account

```powershell
gcloud iam service-accounts create $SERVICE_NAME `
  --display-name="Lost & Found Backend Service Account"

# Grant storage permissions
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/storage.objectAdmin"

# Verify
gcloud iam service-accounts list
```

## Step 4: Build & Push Backend Docker Image

```powershell
# From project root directory
cd C:\Users\Admin\Downloads\project-bolt-sb1-zg4xa6ph

gcloud builds submit --tag "gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest" backend

# This will take 5-10 minutes (installing PyTorch, FAISS, etc)
# Once done, you'll see: DONE
```

## Step 5: Deploy Backend to Cloud Run

```powershell
gcloud run deploy $SERVICE_NAME `
  --image "gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest" `
  --platform managed `
  --region $REGION `
  --service-account $SA_EMAIL `
  --allow-unauthenticated `
  --set-env-vars "GCS_BUCKET=${BUCKET_NAME},USE_SIGNED_URLS=true,SIGNED_URL_EXPIRY=3600,MAX_FILE_SIZE=10485760,MATCH_NOTIFY_PERCENT=70" `
  --memory 2Gi `
  --timeout 60 `
  --quiet

# Get the service URL
gcloud run services describe $SERVICE_NAME `
  --platform managed `
  --region $REGION `
  --format="value(status.url)"
```

**Save the URL printed above** - you'll need it to update firebase.json

## Step 6: Update firebase.json

Edit `project/firebase.json` and set the backend URL in the rewrite:

```json
{
  "hosting": {
    "public": "dist",
    "rewrites": [
      {
        "source": "/api/**",
        "run": {
          "serviceId": "lostfound-backend",
          "region": "us-central1"
        }
      },
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

Or if you prefer to use a custom domain, set the Cloud Run URL directly in the rewrite.

## Step 7: Deploy Frontend to Firebase Hosting

```powershell
# From project root
cd C:\Users\Admin\Downloads\project-bolt-sb1-zg4xa6ph\project

# Install and build
npm install --legacy-peer-deps
npm run build

# Login to Firebase (first time only)
firebase login

# Initialize Firebase Hosting (first time only)
firebase init hosting
# When prompted:
#   - Select your project
#   - Set public directory to "dist"
#   - Configure as SPA: Yes
#   - Overwrite index.html: No (we want SPA routing)

# Deploy
firebase deploy --only hosting

# Get your Hosting URL
firebase open hosting:site
```

**Your app is now live!**

## Step 8: Test the App

1. Open the Firebase Hosting URL printed above
2. Upload an image (it should go to GCS)
3. Upload another image
4. Search and verify matching works
5. Check images load from signed URLs (should be `https://...` URLs)

## Step 9: Configure SMS (Optional)

If you want SMS notifications via Twilio:

```powershell
# Create secrets in Secret Manager
echo "your_twilio_sid" | gcloud secrets create TWILIO_ACCOUNT_SID --data-file=-
echo "your_auth_token" | gcloud secrets create TWILIO_AUTH_TOKEN --data-file=-
echo "+1234567890" | gcloud secrets create TWILIO_FROM_NUMBER --data-file=-

# Grant Cloud Run access to secrets
gcloud secrets add-iam-policy-binding TWILIO_ACCOUNT_SID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/secretmanager.secretAccessor"
gcloud secrets add-iam-policy-binding TWILIO_AUTH_TOKEN `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/secretmanager.secretAccessor"
gcloud secrets add-iam-policy-binding TWILIO_FROM_NUMBER `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/secretmanager.secretAccessor"

# Update Cloud Run with secret references
gcloud run deploy $SERVICE_NAME `
  --region $REGION `
  --update-secrets=TWILIO_ACCOUNT_SID=TWILIO_ACCOUNT_SID:latest,TWILIO_AUTH_TOKEN=TWILIO_AUTH_TOKEN:latest,TWILIO_FROM_NUMBER=TWILIO_FROM_NUMBER:latest `
  --quiet
```

## Monitoring & Logs

```powershell
# View Cloud Run logs
gcloud run logs read $SERVICE_NAME --region $REGION --limit 50

# View real-time logs
gcloud run logs read $SERVICE_NAME --region $REGION --limit 50 --follow

# View a specific error
gcloud run logs read $SERVICE_NAME --region $REGION --limit 100 | Select-String "error"
```

## Cleanup (if needed)

```powershell
# Delete Cloud Run service
gcloud run services delete $SERVICE_NAME --region $REGION --quiet

# Delete Docker image
gcloud container images delete "gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest" --quiet

# Delete GCS bucket (WARNING: deletes all files!)
gsutil -m rm -r "gs://$BUCKET_NAME"

# Delete service account
gcloud iam service-accounts delete $SA_EMAIL --quiet
```

## Troubleshooting

### "gcloud not found"
Install from: https://cloud.google.com/sdk/docs/install

### "Bucket already exists"
Use a different bucket name (they're globally unique)

### "Cloud Build timeout"
Run the build submit again - it may take longer on first run

### "Cloud Run deployment fails"
Check the logs with `gcloud run logs read lostfound-backend --region $REGION`

### "Firebase deploy fails"
Run `firebase login` and `firebase init hosting` first

### Images not loading
Check that `GCS_BUCKET` env var is set in Cloud Run and the bucket exists

See `README_FIREBASE.md` for more details and troubleshooting.
