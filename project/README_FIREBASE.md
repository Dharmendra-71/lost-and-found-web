Firebase Hosting + Cloud Run deploy (quick runbook)
===============================================

This document shows a convenient, minimal path to deploy the frontend to Firebase Hosting and the Python backend to Cloud Run.

Prereqs
- gcloud CLI installed and authenticated (install from https://cloud.google.com/sdk/docs/install)
- firebase-tools (npm) installed
- Billing enabled on your GCP project
- Docker (optional) or use Cloud Build
- A Google Cloud project with owner or editor permissions

**Setup steps (one-time):**
```powershell
# Install gcloud (if needed)
# Windows: Download from https://cloud.google.com/sdk/docs/install or use:
#   scoop install gcloud
#   or choco install google-cloud-sdk

gcloud init  # Log in and select your project
gcloud config set project YOUR_PROJECT_ID
gcloud auth login
```

Replace `YOUR_PROJECT_ID`, `YOUR_REGION` (e.g., `us-central1`), and `YOUR_BUCKET_NAME` (unique globally) in commands below.

1) Build frontend

```powershell
cd project
npm ci
npm run build
```

2) Initialize Firebase Hosting (interactive, one-time)

```powershell
npm i -g firebase-tools
firebase login
cd project
firebase init hosting
# Choose your Firebase project, set public dir to 'dist', single-page app -> Yes
```

3) Deploy frontend (after Cloud Run is ready if you used rewrites)

```powershell
cd project
firebase deploy --only hosting
```

4) Build & push backend image (Cloud Build)

```powershell
$PROJECT=YOUR_GCP_PROJECT_ID
$REGION=us-central1
gcloud auth login
gcloud config set project $PROJECT
gcloud builds submit --tag gcr.io/$PROJECT/lostfound-backend:latest backend
```

5) Deploy to Cloud Run (example env vars)

```powershell
gcloud run deploy lostfound-backend `
  --image gcr.io/$PROJECT/lostfound-backend:latest `
  --platform managed `
  --region $REGION `
  --allow-unauthenticated `
  --set-env-vars MAX_FILE_SIZE=10485760,MATCH_NOTIFY_PERCENT=70
```

7) **Create GCS bucket and service account (recommended, one-time)**

This step sets up durable file storage for uploads and grants the Cloud Run backend permission to access it.

```powershell
$PROJECT_ID = "YOUR_PROJECT_ID"
$REGION = "us-central1"
$BUCKET_NAME = "lostfound-uploads-prod-${PROJECT_ID}"  # Must be globally unique

# Create bucket (standard storage, single region for cost savings)
gsutil mb -c STANDARD -l $REGION "gs://$BUCKET_NAME"

# Verify bucket was created
gsutil ls

# Create a service account for the backend (if using dedicated SA instead of default)
gcloud iam service-accounts create lostfound-backend `
  --display-name="Lost & Found Backend Service Account"

# Get the service account email
$SERVICE_ACCOUNT_EMAIL = "lostfound-backend@${PROJECT_ID}.iam.gserviceaccount.com"

# Grant storage.objectAdmin role (allows upload, read, delete, and sign URLs)
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SERVICE_ACCOUNT_EMAIL" `
  --role="roles/storage.objectAdmin"

# Verify the binding
gcloud projects get-iam-policy $PROJECT_ID `
  --flatten="bindings[].members" `
  --filter="bindings.role:roles/storage.objectAdmin" | Select-String "lostfound-backend"
```

8) **Deploy backend to Cloud Run with GCS support**

```powershell
$PROJECT_ID = "YOUR_PROJECT_ID"
$REGION = "us-central1"
$BUCKET_NAME = "lostfound-uploads-prod-${PROJECT_ID}"
$SERVICE_ACCOUNT_EMAIL = "lostfound-backend@${PROJECT_ID}.iam.gserviceaccount.com"

# Build and push image using Cloud Build
gcloud builds submit --tag "gcr.io/${PROJECT_ID}/lostfound-backend:latest" backend

# Deploy to Cloud Run with GCS bucket and signed URL support
gcloud run deploy lostfound-backend `
  --image "gcr.io/${PROJECT_ID}/lostfound-backend:latest" `
  --platform managed `
  --region $REGION `
  --service-account $SERVICE_ACCOUNT_EMAIL `
  --allow-unauthenticated `
  --set-env-vars GCS_BUCKET=$BUCKET_NAME,USE_SIGNED_URLS=true,SIGNED_URL_EXPIRY=3600,MAX_FILE_SIZE=10485760,MATCH_NOTIFY_PERCENT=70 `
  --memory 2Gi `
  --timeout 60
```

**Env var guide:**
- `GCS_BUCKET`: bucket name for uploads (required for GCS storage)
- `USE_SIGNED_URLS`: set to `true` to generate temporary signed URLs for images (recommended for private buckets)
- `SIGNED_URL_EXPIRY`: signed URL lifetime in seconds (default `3600` = 1 hour)
- `MAX_FILE_SIZE`: max upload size in bytes (default `5242880` = 5 MiB)
- `MATCH_NOTIFY_PERCENT`: similarity threshold to trigger notifications (0–100)
- `MATCH_NOTIFY_K`: number of top candidates to check for matches

9) **Update Firebase Hosting rewrite to point to Cloud Run service**

Verify or update `project/firebase.json` to rewrite API calls to Cloud Run:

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

10) **Deploy frontend to Firebase Hosting**

```powershell
cd project
npm ci
npm run build
firebase deploy --only hosting
```

11) **Configure secrets (Twilio, optional)**

If you use SMS notifications, store Twilio credentials in Secret Manager:

```powershell
$PROJECT_ID = "YOUR_PROJECT_ID"

# Create secrets interactively or from file
echo "your_twilio_account_sid" | gcloud secrets create TWILIO_ACCOUNT_SID --data-file=-
echo "your_twilio_auth_token" | gcloud secrets create TWILIO_AUTH_TOKEN --data-file=-
echo "+1234567890" | gcloud secrets create TWILIO_PHONE_NUMBER --data-file=-

# Grant Cloud Run service account secret accessor role
$SERVICE_ACCOUNT_EMAIL = "lostfound-backend@${PROJECT_ID}.iam.gserviceaccount.com"
gcloud secrets add-iam-policy-binding TWILIO_ACCOUNT_SID `
  --member="serviceAccount:$SERVICE_ACCOUNT_EMAIL" `
  --role="roles/secretmanager.secretAccessor"
gcloud secrets add-iam-policy-binding TWILIO_AUTH_TOKEN `
  --member="serviceAccount:$SERVICE_ACCOUNT_EMAIL" `
  --role="roles/secretmanager.secretAccessor"
gcloud secrets add-iam-policy-binding TWILIO_PHONE_NUMBER `
  --member="serviceAccount:$SERVICE_ACCOUNT_EMAIL" `
  --role="roles/secretmanager.secretAccessor"

# Deploy with secret refs (optional; can also set in Cloud Run env vars)
gcloud run deploy lostfound-backend `
  ... `
  --set-secrets=TWILIO_ACCOUNT_SID=TWILIO_ACCOUNT_SID:latest,TWILIO_AUTH_TOKEN=TWILIO_AUTH_TOKEN:latest,TWILIO_PHONE_NUMBER=TWILIO_PHONE_NUMBER:latest
```



Notes
-----

- **firebase.json**: The provided config routes `/api/**` to Cloud Run service `lostfound-backend` in `us-central1`. Update the region if you deploy to a different region.
- **GCS bucket naming**: Bucket names are globally unique. Use a suffix like your project ID to avoid conflicts.
- **Service account**: The dedicated service account `lostfound-backend` is recommended for security (principle of least privilege). It is granted `roles/storage.objectAdmin` to upload, read, and sign URLs.
- **Signed URLs**: When `USE_SIGNED_URLS=true`, the backend generates temporary signed URLs (1 hour by default) that allow access to private bucket objects without making the bucket public. This is more secure than public buckets.
- **Workload Identity**: Cloud Run automatically uses the service account's credentials for API calls (no key file needed).
- **GPU inference**: Cloud Run is CPU-only. For GPU-backed embedding/search, use GKE or Vertex AI.
- **Cost optimization**: Standard storage with single-region placement is cheaper. Adjust `--memory` and `--timeout` in the Cloud Run deploy command as needed (2GB is recommended for FAISS + PyTorch models).

Troubleshooting
---------------

**"gcloud not found"**: Install Google Cloud SDK from https://cloud.google.com/sdk/docs/install

**"Permission denied" errors**: Ensure you have owner/editor role on the GCP project. Run `gcloud auth login` and select the correct project.

## GitHub Actions (CI/CD)

You can automate build & deploy using GitHub Actions. Add the following repository secrets in GitHub Settings → Secrets:

- `GCP_PROJECT` — your GCP project id
- `GCP_SA_KEY` — JSON service account key (the whole file contents). The key must have roles: `roles/cloudbuild.builds.builder` (or owner) and `roles/iam.serviceAccountUser` for the Cloud Run service account.
- `CLOUD_RUN_SA_EMAIL` — email of the Cloud Run service account to run the service (e.g., `lostfound-backend@PROJECT.iam.gserviceaccount.com`)
- `GCS_BUCKET` — your uploads bucket name
- `FIREBASE_TOKEN` — Firebase CI token (generate with `firebase login:ci` locally)

We include a sample workflow at `.github/workflows/deploy.yml` that:
- Builds the frontend
- Uses Cloud Build to build and push the backend image to GCR
- Deploys the backend to Cloud Run
- Deploys the frontend to Firebase Hosting

Notes:
- The workflow requires the `GCP_SA_KEY` JSON for authentication. If you prefer, you can configure the workflow to use Workload Identity (GitHub Workflows -> Workload Identity Federation) instead of a service account key.
- Ensure `CLOUD_RUN_SA_EMAIL` has `roles/storage.objectAdmin` and access to Secret Manager if you use secrets.


**"Bucket already exists"**: Each bucket name is globally unique. If the name is taken, use a different suffix (e.g., timestamp, random suffix).

**Cloud Run service not receiving requests**: Check that `firebase.json` matches your Cloud Run service name and region. Redeploy hosting with `firebase deploy --only hosting` after updating.

**Signed URL generation fails**: Ensure the service account has `roles/storage.objectAdmin` and that Cloud Run is using the service account (check `--service-account` in the deploy command).

Next steps
----------

1. If you haven't already, install `gcloud` CLI and run `gcloud init`.
2. Copy the commands above into a PowerShell terminal and replace the placeholders (`YOUR_PROJECT_ID`, `YOUR_REGION`, `YOUR_BUCKET_NAME`).
3. Run step-by-step: bucket creation → service account → Cloud Run deploy → Firebase Hosting deploy.
4. Verify the live app at the Firebase Hosting URL (printed after `firebase deploy`).
5. Test uploads and matching end-to-end.

If you need help with any step, check the GCP or Firebase documentation links below:
- https://cloud.google.com/storage/docs/quickstart-gsutil
- https://cloud.google.com/run/docs/deploying
- https://firebase.google.com/docs/hosting/quickstart
- https://cloud.google.com/docs/authentication/application-default-credentials
