#!/usr/bin/env bash
set -euo pipefail

# Deploy private Slinguazzo Parents Portal to Cloud Run with IAP enabled.
# Usage:
#   GCP_PROJECT="my-gcp-project" \
#   PARENTS_EMAILS="user:riccardo@example.com,user:kate@example.com" \
#   ./parents-portal/deploy.sh

GCP_PROJECT="${GCP_PROJECT:?Set GCP_PROJECT}"
GCP_REGION="${GCP_REGION:-europe-west1}"
SERVICE_NAME="${SERVICE_NAME:-slinguazzo-parents}"
PARENTS_EMAILS="${PARENTS_EMAILS:?Set comma-separated IAM members (e.g. user:riccardo@...,user:kate@...)}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🚀 Deploying ${SERVICE_NAME} to Cloud Run (${GCP_PROJECT} / ${GCP_REGION}) with --iap..."
gcloud beta run deploy "${SERVICE_NAME}" \
  --project="${GCP_PROJECT}" \
  --region="${GCP_REGION}" \
  --source="${SCRIPT_DIR}" \
  --no-allow-unauthenticated \
  --iap \
  --min-instances=0 \
  --max-instances=2 \
  --memory=256Mi

IFS=',' read -ra MEMBERS <<< "${PARENTS_EMAILS}"
for member in "${MEMBERS[@]}"; do
  member_trimmed="$(echo "${member}" | xargs)"
  echo "🔐 Granting roles/iap.httpsResourceAccessor to ${member_trimmed}..."
  gcloud beta iap web add-iam-policy-binding \
    --project="${GCP_PROJECT}" \
    --region="${GCP_REGION}" \
    --resource-type=cloud-run \
    --service="${SERVICE_NAME}" \
    --member="${member_trimmed}" \
    --role="roles/iap.httpsResourceAccessor"
done

echo "✅ Done! Only allowlisted parent accounts can access ${SERVICE_NAME} via IAP."
