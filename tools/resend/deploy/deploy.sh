#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════
#  Resend Webhook — Deploy to VPS
#  通用联系邮箱转发服务 (contact.escapemobius.cc)
# ═══════════════════════════════════════════════

VPS_HOST="root@65.75.220.11"
VPS_DIR="/opt/contact"
DOMAIN="contact.escapemobius.cc"
CONTAINER_PORT="3482"

echo "╔═══════════════════════════════════════╗"
echo "║  Resend Webhook — Contact Forward     ║"
echo "╚═══════════════════════════════════════╝"
echo ""

# Step 1: Sync files to VPS
echo "[1/4] Syncing files to VPS..."
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
rsync -avz --delete \
  --exclude 'node_modules' \
  --exclude '.env' \
  -e ssh \
  "${ROOT_DIR}/" \
  "${VPS_HOST}:${VPS_DIR}/"

# Step 2: Ensure .env exists on VPS
echo "[2/4] Checking .env..."
ssh "${VPS_HOST}" "
  if [ ! -f ${VPS_DIR}/.env ]; then
    cp ${VPS_DIR}/.env.example ${VPS_DIR}/.env
    echo '  → Created .env from example. EDIT ${VPS_DIR}/.env with your Resend API key and QQ email!'
  else
    echo '  → .env exists'
  fi
"

# Step 3: Build and start containers
echo "[3/4] Building and starting containers..."
ssh "${VPS_HOST}" "
  cd ${VPS_DIR}
  docker compose down --remove-orphans 2>/dev/null || true
  docker compose build --no-cache
  docker compose up -d
"

# Step 4: Health check
echo "[4/4] Running health check..."
sleep 3
HEALTH=$(ssh "${VPS_HOST}" "curl -sf http://localhost:${CONTAINER_PORT}/health || echo 'FAIL'")
echo "  → Health: ${HEALTH}"

echo ""
echo "╔═══════════════════════════════════════╗"
echo "║  Deploy complete!                     ║"
echo "║  https://${DOMAIN}     ║"
echo "║  Webhook: https://${DOMAIN}/webhook   ║"
echo "╚═══════════════════════════════════════╝"
echo ""
echo "NEXT: Add contact.escapemobius.cc to host nginx (see deploy/host-nginx-snippet.conf)"
