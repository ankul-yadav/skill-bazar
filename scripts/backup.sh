#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# SkillBazar Database Backup Script
# Add to cron: 0 2 * * * /var/www/skillbazar/scripts/backup.sh
# ═══════════════════════════════════════════════════════════════════

BACKUP_DIR="/var/backups/skillbazar"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/skillbazar_$DATE.gz"

mkdir -p $BACKUP_DIR

echo "📦 Creating backup: $BACKUP_FILE"
mongodump --db skillbazar --gzip --archive="$BACKUP_FILE"

# Keep only last 7 backups
ls -t $BACKUP_DIR/*.gz | tail -n +8 | xargs -r rm

echo "✅ Backup complete: $BACKUP_FILE"
echo "📁 Total backups: $(ls $BACKUP_DIR/*.gz | wc -l)"
