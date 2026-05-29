#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# SkillBazar Deploy Script
# Run this every time you want to update the server
# Usage: bash scripts/deploy.sh
# ═══════════════════════════════════════════════════════════════════

set -e
cd /var/www/skillbazar

echo "🚀 Deploying SkillBazar..."

# ── Pull latest code ─────────────────────────────────────────────
echo "📥 Pulling latest code..."
git pull origin main

# ── Backend ──────────────────────────────────────────────────────
echo "⚙️  Installing backend dependencies..."
cd backend
npm ci --only=production

# Copy production env if not exists
if [ ! -f .env ]; then
  cp .env.production .env
  echo "⚠️  Created .env from .env.production — please review it!"
fi

echo "🔄 Restarting backend with PM2..."
pm2 restart skillbazar-backend 2>/dev/null || pm2 start server.js --name skillbazar-backend
pm2 save

# ── Frontend ─────────────────────────────────────────────────────
echo "⚛️  Building frontend..."
cd ../frontend
npm ci
npm run build

# ── Nginx ────────────────────────────────────────────────────────
echo "🌐 Reloading Nginx..."
sudo nginx -t
sudo systemctl reload nginx

# ── Status ───────────────────────────────────────────────────────
echo ""
echo "✅ Deployment complete!"
echo ""
pm2 list
echo ""
echo "Backend status: $(pm2 show skillbazar-backend | grep status | head -1)"
echo "Nginx status:   $(sudo systemctl is-active nginx)"
echo "MongoDB status: $(sudo systemctl is-active mongod)"
