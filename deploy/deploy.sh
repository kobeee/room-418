#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════
#  Room 418 — Deploy to VPS
#  Usage: ./deploy.sh
# ═══════════════════════════════════════════════

VPS_HOST="root@65.75.220.11"
VPS_DIR="/opt/room418"
DOMAIN="room-418.escapemobius.cc"

echo "╔═══════════════════════════════════════╗"
echo "║  Room 418 — Deploy Script             ║"
echo "╚═══════════════════════════════════════╝"
echo ""

# Step 1: Sync files to VPS
echo "[1/5] Syncing files to VPS..."
rsync -avz --delete \
  --exclude 'nginx/ssl' \
  --exclude 'node_modules' \
  --exclude '.env' \
  -e ssh \
  "$(dirname "$0")/" \
  "${VPS_HOST}:${VPS_DIR}/"

# Step 2: Ensure .env exists on VPS
echo "[2/5] Checking .env..."
ssh "${VPS_HOST}" "
  if [ ! -f ${VPS_DIR}/.env ]; then
    cp ${VPS_DIR}/.env.example ${VPS_DIR}/.env
    PASS=\$(openssl rand -hex 16)
    sed -i \"s/room418-change-me-in-production/\${PASS}/\" ${VPS_DIR}/.env
    echo '  → Generated new .env with random Redis password'
  else
    echo '  → .env already exists, skipping'
  fi
"

# Step 3: Setup SSL if not present
echo "[3/5] Checking SSL certificates..."
ssh "${VPS_HOST}" "
  if [ ! -f ${VPS_DIR}/nginx/ssl/fullchain.pem ]; then
    echo '  → Installing certbot and obtaining certificate...'
    apt-get update -qq && apt-get install -y -qq certbot > /dev/null 2>&1
    # Stop anything on port 80 temporarily
    docker stop room418-nginx 2>/dev/null || true
    certbot certonly --standalone -d ${DOMAIN} --non-interactive --agree-tos --email admin@escapemobius.cc
    mkdir -p ${VPS_DIR}/nginx/ssl
    cp /etc/letsencrypt/live/${DOMAIN}/fullchain.pem ${VPS_DIR}/nginx/ssl/
    cp /etc/letsencrypt/live/${DOMAIN}/privkey.pem ${VPS_DIR}/nginx/ssl/
    echo '  → SSL certificates obtained'
  else
    echo '  → SSL certificates exist, skipping'
  fi
"

# Step 4: Build and start containers
echo "[4/5] Building and starting containers..."
ssh "${VPS_HOST}" "
  cd ${VPS_DIR}
  docker compose down --remove-orphans 2>/dev/null || true
  docker compose build --no-cache
  docker compose up -d
"

# Step 5: Health check
echo "[5/5] Running health check..."
sleep 5
HEALTH=$(ssh "${VPS_HOST}" "curl -sf http://localhost:3480/health || echo 'FAIL'")
echo "  → API health: ${HEALTH}"

echo ""
echo "╔═══════════════════════════════════════╗"
echo "║  Deploy complete!                     ║"
echo "║  https://${DOMAIN}       ║"
echo "╚═══════════════════════════════════════╝"
