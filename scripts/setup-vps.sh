#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# SkillBazar VPS Setup Script
# Run this ONCE on a fresh Ubuntu 22.04 server
# Usage: bash setup-vps.sh
# ═══════════════════════════════════════════════════════════════════

set -e  # Exit on any error

echo "🚀 Setting up SkillBazar on VPS..."

# ── 1. Update system ─────────────────────────────────────────────
echo "📦 Updating system..."
sudo apt update && sudo apt upgrade -y

# ── 2. Install Node.js 18 ────────────────────────────────────────
echo "📦 Installing Node.js 18..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# ── 3. Install MongoDB ───────────────────────────────────────────
echo "📦 Installing MongoDB..."
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update && sudo apt install -y mongodb-org
sudo systemctl start mongod && sudo systemctl enable mongod

# ── 4. Install Nginx ─────────────────────────────────────────────
echo "📦 Installing Nginx..."
sudo apt install -y nginx
sudo systemctl start nginx && sudo systemctl enable nginx

# ── 5. Install PM2 ───────────────────────────────────────────────
echo "📦 Installing PM2..."
sudo npm install -g pm2
pm2 startup | tail -1 | sudo bash

# ── 6. Install Certbot (SSL) ─────────────────────────────────────
echo "📦 Installing Certbot..."
sudo apt install -y certbot python3-certbot-nginx

# ── 7. Firewall ──────────────────────────────────────────────────
echo "🔒 Configuring firewall..."
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

# ── 8. Create project directory ──────────────────────────────────
echo "📁 Creating project directory..."
sudo mkdir -p /var/www/skillbazar
sudo chown -R $USER:$USER /var/www/skillbazar
mkdir -p /var/www/skillbazar/logs

echo ""
echo "✅ VPS setup complete!"
echo ""
echo "Next steps:"
echo "  1. Upload your code: git clone your-repo /var/www/skillbazar"
echo "  2. Configure .env:   nano /var/www/skillbazar/backend/.env.production"
echo "  3. Run deploy:       bash /var/www/skillbazar/scripts/deploy.sh"
echo "  4. Setup SSL:        sudo certbot --nginx -d your-domain.com"
