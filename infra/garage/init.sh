#!/usr/bin/env bash
# =============================================================================
# Garage One-Time Bootstrap Script
# Run ONCE after `docker compose up -d garage` to initialize the cluster,
# create the upload bucket, and generate S3 access credentials.
# =============================================================================
set -euo pipefail

CONTAINER="ithvir-garage"
BUCKET="ithvir-uploads"
KEY_NAME="ithvir-app-key"
CORS_ORIGIN="${CORS_ORIGIN:-http://localhost:3001}"

# Helper: run a garage command inside the container
garage() {
  docker exec "$CONTAINER" /garage "$@"
}

echo "⏳ Waiting for Garage to be healthy..."
until docker exec "$CONTAINER" /garage status &>/dev/null; do
  sleep 2
done
echo "✅ Garage is up."

# ---------------------------------------------------------------------------
# 1. Assign layout to the single node
# ---------------------------------------------------------------------------
echo ""
echo "📐 Assigning cluster layout..."
NODE_ID=$(garage status 2>/dev/null | awk '/[0-9a-f]{16}/ { print $1; exit }')

if [ -z "$NODE_ID" ]; then
  echo "❌ Could not detect node ID. Is Garage running?" >&2
  exit 1
fi

echo "   Node ID: $NODE_ID"
garage layout assign -z dc1 -c 10G "$NODE_ID"
garage layout apply --version 1
echo "✅ Layout applied."

# ---------------------------------------------------------------------------
# 2. Create bucket
# ---------------------------------------------------------------------------
echo ""
echo "🪣 Creating bucket: $BUCKET..."
if garage bucket list 2>/dev/null | grep -q "^$BUCKET$"; then
  echo "   Bucket already exists, skipping."
else
  garage bucket create "$BUCKET"
  echo "✅ Bucket created."
fi

# ---------------------------------------------------------------------------
# 3. Create API key
# ---------------------------------------------------------------------------
echo ""
echo "🔑 Creating API key: $KEY_NAME..."
KEY_INFO=$(garage key create "$KEY_NAME" 2>/dev/null || garage key info "$KEY_NAME" 2>/dev/null)
KEY_ID=$(echo "$KEY_INFO" | grep 'Key ID:' | sed 's/.*Key ID: //')
SECRET_KEY=$(echo "$KEY_INFO" | grep 'Secret key:' | sed 's/.*Secret key: //')


if [ -z "$KEY_ID" ] || [ -z "$SECRET_KEY" ]; then
  # Key may already exist – fetch existing info
  KEY_INFO=$(garage key info "$KEY_NAME" 2>/dev/null)
  KEY_ID=$(echo "$KEY_INFO" | grep 'Key ID:' | sed 's/.*Key ID: //')
  SECRET_KEY=$(echo "$KEY_INFO" | grep 'Secret key:' | sed 's/.*Secret key: //')
fi

echo "✅ Key ready."

# ---------------------------------------------------------------------------
# 4. Grant key access to bucket
# ---------------------------------------------------------------------------
echo ""
echo "🔐 Granting read/write/owner on $BUCKET to $KEY_NAME..."
garage bucket allow \
  --read --write --owner \
  "$BUCKET" \
  --key "$KEY_NAME"
echo "✅ Permissions granted."

# ---------------------------------------------------------------------------
# 5. Configure Website & CORS (Allow anonymous access on port 3902)
# ---------------------------------------------------------------------------
echo ""
echo "🌐 Enabling public website access on $BUCKET..."
garage bucket website --allow "$BUCKET"
echo "✅ Website access enabled."

echo ""
echo "🌐 Setting CORS for origin: $CORS_ORIGIN ..."
garage bucket website --allow-cors "$CORS_ORIGIN" "$BUCKET"

# ---------------------------------------------------------------------------
# 6. Print credentials
# ---------------------------------------------------------------------------
echo ""
echo "============================================================"
echo "  ✅ Garage bootstrap complete!"
echo "============================================================"
echo ""
echo "  Add the following to apps/server/.env:"
echo ""
echo "  GARAGE_S3_ENDPOINT=http://localhost:3900"
echo "  GARAGE_S3_REGION=garage"
echo "  GARAGE_S3_BUCKET=$BUCKET"
echo "  GARAGE_S3_PUBLIC_URL=http://$BUCKET.web.garage.localhost:3902"
echo "  GARAGE_S3_ACCESS_KEY_ID=$KEY_ID"
echo "  GARAGE_S3_SECRET_ACCESS_KEY=$SECRET_KEY"
echo ""
echo "  Add the following to apps/web/.env:"
echo ""
echo "  VITE_GARAGE_S3_ENDPOINT=http://localhost:3900"
echo "  VITE_GARAGE_S3_REGION=garage"
echo "  VITE_GARAGE_S3_BUCKET=$BUCKET"
echo "  VITE_GARAGE_S3_PUBLIC_URL=http://$BUCKET.web.garage.localhost:3902"
echo ""
echo "============================================================"

# ---------------------------------------------------------------------------
# 7. Apply CORS for S3 API Endpoint
# ---------------------------------------------------------------------------
echo ""
echo "============================================================"
echo "  ✅ Applying CORS rules to the S3 API Endpoint..."
echo "============================================================"
GARAGE_S3_ACCESS_KEY_ID=$KEY_ID GARAGE_S3_SECRET_ACCESS_KEY=$SECRET_KEY node ../../packages/storage/scripts/init-cors.mjs

