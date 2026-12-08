#!/usr/bin/env bash
# Backup PostgreSQL: pg_dump format custom ke folder lokal, lalu unggah ke bucket S3-compatible
# di luar VPS (mis. bucket R2 khusus backup). Pemakaian dan variabel: lihat docs/deployment.md.
set -euo pipefail
umask 077

: "${DATABASE_URL:?DATABASE_URL belum diisi}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/becraft}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"

# libpq menolak parameter `schema` yang dipakai Prisma.
db_url="${DATABASE_URL%%\?*}"

mkdir -p "$BACKUP_DIR"
file="$BACKUP_DIR/becraft-$(date -u +%Y%m%dT%H%M%SZ).dump"

pg_dump --format=custom --no-owner --no-privileges --file="$file.tmp" "$db_url"
# Pastikan berkas bisa dibaca sebelum dianggap backup yang sah.
pg_restore --list "$file.tmp" >/dev/null
mv "$file.tmp" "$file"
echo "Backup lokal: $file ($(du -h "$file" | cut -f1))"

if [[ -n "${BACKUP_S3_BUCKET:-}" ]]; then
  : "${BACKUP_S3_ENDPOINT:?BACKUP_S3_ENDPOINT belum diisi}"
  : "${BACKUP_S3_ACCESS_KEY_ID:?BACKUP_S3_ACCESS_KEY_ID belum diisi}"
  : "${BACKUP_S3_SECRET_ACCESS_KEY:?BACKUP_S3_SECRET_ACCESS_KEY belum diisi}"
  AWS_ACCESS_KEY_ID="$BACKUP_S3_ACCESS_KEY_ID" \
    AWS_SECRET_ACCESS_KEY="$BACKUP_S3_SECRET_ACCESS_KEY" \
    AWS_DEFAULT_REGION="${BACKUP_S3_REGION:-auto}" \
    aws s3 cp "$file" "s3://$BACKUP_S3_BUCKET/postgres/$(basename "$file")" \
    --endpoint-url "$BACKUP_S3_ENDPOINT" --only-show-errors
  echo "Terunggah ke s3://$BACKUP_S3_BUCKET/postgres/$(basename "$file")"
else
  echo "PERINGATAN: BACKUP_S3_BUCKET kosong, backup hanya ada di VPS ini." >&2
fi

find "$BACKUP_DIR" -name 'becraft-*.dump' -type f -mtime "+$BACKUP_RETENTION_DAYS" -delete
