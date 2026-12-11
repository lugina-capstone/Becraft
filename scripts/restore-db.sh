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
env_file="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/.env"
if [[ -z "$production" && -f "$env_file" ]]; then
  production="$(sed -En "s/^[[:space:]]*(export[[:space:]]+)?DATABASE_URL[[:space:]]*=[[:space:]]*//p" "$env_file" | tail -n 1)"
  production="${production%"${production##*[![:space:]]}"}"
  production="${production#[\"\']}"
  production="${production%[\"\']}"
fi
production="${production%%\?*}"

# Memulihkan ke database production menimpa data yang sedang dipakai.
if [[ -n "$production" && "$target" == "$production" && "${CONFIRM_RESTORE_PRODUCTION:-}" != "ya" ]]; then
  echo "Tujuan sama dengan DATABASE_URL production." >&2
  echo "Hentikan aplikasi dulu, lalu ulangi dengan CONFIRM_RESTORE_PRODUCTION=ya." >&2
  exit 1
fi

pg_restore --list "$file" >/dev/null

# Schema dikosongkan dulu: `pg_restore --clean` gagal bila database tujuan punya objek
# (mis. foreign key dari migrasi yang lebih baru) yang tidak ada di berkas backup.
{
  echo 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;'
  pg_restore --no-owner --no-privileges --file=- "$file"
} | PGOPTIONS="--client-min-messages=warning" psql --quiet --set ON_ERROR_STOP=1 --single-transaction --file=- --dbname="$target" >/dev/null
echo "Pemulihan selesai dari $file"
