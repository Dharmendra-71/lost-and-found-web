# Firebase + Cloud Run Deploy Script
# Run this script after setting your GCP PROJECT_ID, REGION, and BUCKET_NAME

# Configuration (UPDATE THESE)
$PROJECT_ID = "YOUR_GCP_PROJECT_ID"
$REGION = "us-central1"
$SERVICE_NAME = "lostfound-backend"
$BUCKET_NAME = "lostfound-uploads-prod-${PROJECT_ID}"

Write-Host "Deploying to Firebase Hosting + Cloud Run" -ForegroundColor Green
Write-Host "Project: $PROJECT_ID | Region: $REGION" -ForegroundColor Cyan

# Step 1: Ensure GCS bucket exists
Write-Host "`n[1/6] Creating GCS bucket..." -ForegroundColor Yellow
gsutil mb -c STANDARD -l $REGION "gs://$BUCKET_NAME" 2>&1 | Select-Object -SkipLast 1
Write-Host "✓ Bucket ready (or already exists)" -ForegroundColor Green

# Step 2: Create service account
Write-Host "`n[2/6] Setting up service account..." -ForegroundColor Yellow
$SA_EMAIL = "${SERVICE_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
gcloud iam service-accounts create $SERVICE_NAME --display-name="Lost & Found Backend" 2>&1 | Select-Object -SkipLast 1
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/storage.objectAdmin" | Out-Null
Write-Host "✓ Service account created and granted storage.objectAdmin" -ForegroundColor Green

# Step 3: Build and push backend image
Write-Host "`n[3/6] Building and pushing backend Docker image..." -ForegroundColor Yellow
gcloud builds submit --tag "gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest" backend
Write-Host "✓ Backend image pushed to Container Registry" -ForegroundColor Green

# Step 4: Deploy backend to Cloud Run
Write-Host "`n[4/6] Deploying backend to Cloud Run..." -ForegroundColor Yellow
gcloud run deploy $SERVICE_NAME `
  --image "gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest" `
  --platform managed `
  --region $REGION `
  --service-account $SA_EMAIL `
  --allow-unauthenticated `
  --set-env-vars "GCS_BUCKET=${BUCKET_NAME},USE_SIGNED_URLS=true,SIGNED_URL_EXPIRY=3600,MAX_FILE_SIZE=10485760,MATCH_NOTIFY_PERCENT=70" `
  --memory 2Gi `
  --timeout 60
Write-Host "✓ Backend deployed to Cloud Run" -ForegroundColor Green

# Step 5: Deploy frontend to Firebase Hosting
Write-Host "`n[5/6] Deploying frontend to Firebase Hosting..." -ForegroundColor Yellow
firebase deploy --only hosting
Write-Host "✓ Frontend deployed to Firebase Hosting" -ForegroundColor Green

# Step 6: Print deployment info
Write-Host "`n[6/6] Deployment complete!" -ForegroundColor Green
Write-Host "`nYour app is now live:" -ForegroundColor Cyan
$CLOUD_RUN_URL = gcloud run services describe $SERVICE_NAME --platform managed --region $REGION --format="value(status.url)" 2>/dev/null
Write-Host "Backend: $CLOUD_RUN_URL" -ForegroundColor Cyan
Write-Host "Frontend: Check Firebase Console for Hosting URL" -ForegroundColor Cyan
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Test the app by uploading an image"
Write-Host "2. Configure Twilio secrets (optional) for SMS notifications"
Write-Host "3. Monitor Cloud Run logs: gcloud run logs read $SERVICE_NAME --region=$REGION"
