#!/usr/bin/env bash
# Deploy manual di VPS: ambil kode terbaru, pasang dependency, migrasi, build, restart, cek kesehatan.
# Pemakaian dan variabel: lihat docs/deployment.md.
set -euo pipefail

APP_DIR="${APP_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
BRANCH="${BRANCH:-main}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/api/health}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-60}"

if [[ -z "${RESTART_CMD:-}" ]]; then
  echo "RESTART_CMD belum diisi, mis. RESTART_CMD='sudo systemctl restart becraft'." >&2
  exit 1
fi

cd "$APP_DIR"

if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "Ada perubahan lokal yang belum di-commit di $APP_DIR. Batalkan deploy." >&2
  exit 1
fi

previous="$(git rev-parse HEAD)"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git merge --ff-only "origin/$BRANCH"
current="$(git rev-parse HEAD)"
echo "Deploy $previous -> $current"

npm ci
npm run db:deploy
npm run build

bash -c "$RESTART_CMD"

deadline=$((SECONDS + HEALTH_TIMEOUT))
until curl --fail --silent --show-error --max-time 5 "$HEALTH_URL" >/dev/null 2>&1; do
  if ((SECONDS >= deadline)); then
    echo "Cek kesehatan gagal: $HEALTH_URL tidak sehat setelah ${HEALTH_TIMEOUT} detik." >&2
    echo "Periksa log aplikasi. Commit sebelumnya: $previous (rollback: docs/deployment.md)." >&2
    exit 1
  fi
  sleep 2
done

echo "Deploy selesai: $current sehat di $HEALTH_URL"
