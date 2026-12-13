#!/bin/sh
# Restore a backup. Test the file first, then restore to a scratch database.
# Usage: ./scripts/restore.sh <file.sql.gz> [host] [user] [database]
set -eu

FILE="${1:?give the backup file}"
HOST="${2:-127.0.0.1}"
USER="${3:-reactify}"
DATABASE="${4:-reactify}"

if [ ! -f "$FILE" ]; then
  echo "No such file: $FILE" >&2
  exit 1
fi

gzip -t "$FILE"
echo "File is readable: $FILE"

TEST_DB="${DATABASE}_restore_test"
dropdb --if-exists --host "$HOST" --username "$USER" "$TEST_DB"
createdb --host "$HOST" --username "$USER" "$TEST_DB"

gunzip -c "$FILE" | psql --host "$HOST" --username "$USER" --dbname "$TEST_DB" --quiet

COUNT="$(psql --host "$HOST" --username "$USER" --dbname "$TEST_DB" -tAc \
  "select count(*) from information_schema.tables where table_schema = 'public'")"
echo "Restore test passed: $COUNT tables in $TEST_DB"
echo "Check the data, then run: dropdb $TEST_DB"
