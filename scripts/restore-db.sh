#!/usr/bin/env bash
# Pulihkan berkas backup ke database tujuan. Dipakai untuk uji pemulihan ke database uji,
# atau pemulihan production setelah insiden. Pemakaian: lihat docs/deployment.md.
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Pemakaian: RESTORE_DATABASE_URL=... $0 <berkas.dump>" >&2
  exit 1
fi
file="$1"
: "${RESTORE_DATABASE_URL:?RESTORE_DATABASE_URL belum diisi}"

if [[ ! -f "$file" ]]; then
  echo "Berkas tidak ditemukan: $file" >&2
  exit 1
fi

target="${RESTORE_DATABASE_URL%%\?*}"
production="${DATABASE_URL:-}"
production="${production%%\?*}"

# Memulihkan ke database production menimpa data yang sedang dipakai.
if [[ -n "$production" && "$target" == "$production" && "${CONFIRM_RESTORE_PRODUCTION:-}" != "ya" ]]; then
  echo "Tujuan sama dengan DATABASE_URL production." >&2
  echo "Hentikan aplikasi dulu, lalu ulangi dengan CONFIRM_RESTORE_PRODUCTION=ya." >&2
  exit 1
fi

pg_restore --clean --if-exists --no-owner --no-privileges --single-transaction \
  --dbname="$target" "$file"
echo "Pemulihan selesai dari $file"
