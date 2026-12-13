#!/bin/sh
# Daily database backup. Usage: ./scripts/backup.sh [host] [user] [database]
# Keeps 14 days. Run it from cron or from the backup container.
set -eu

HOST="${1:-127.0.0.1}"
USER="${2:-reactify}"
DATABASE="${3:-reactify}"
DIR="${BACKUP_DIR:-./backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="$DIR/${DATABASE}-${STAMP}.sql.gz"

mkdir -p "$DIR"

if ! pg_dump --host "$HOST" --username "$USER" --no-owner --clean --if-exists "$DATABASE" | gzip > "$FILE"; then
  echo "Backup failed. Check the database connection." >&2
  rm -f "$FILE"
  exit 1
fi

# A backup that cannot be opened is not a backup.
gzip -t "$FILE"
echo "Backup written: $FILE"

find "$DIR" -name "${DATABASE}-*.sql.gz" -mtime +14 -delete
