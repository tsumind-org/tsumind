#!/usr/bin/env bash
# neon.sh - thao tác DB production bằng chuỗi kết nối ở bó `neon-tsumind` trong kho (ADR-0058), không in chuỗi đó.
#
#   ./scripts/neon.sh psql -c 'select 1'      # phiên mặc định CHỈ ĐỌC; ghi: đặt NEON_GHI=1
#   ./scripts/neon.sh dump -Fc -f <tệp>       # pg_dump 18 (Neon chạy Postgres 18, bản cũ hơn bị từ chối)
#   ./scripts/neon.sh migrate                 # npm run db:migrate lên production - chỉ khi chủ dự án đã duyệt
set -euo pipefail
case "${1:-}" in psql | dump | migrate) ;; *) sed -n '2,6p' "$0"; exit 2 ;; esac
KHO_BO="neon-tsumind" KHO_BIEN="NEON_DATABASE_URL"
. "$(dirname "$0")/token-kho.sh"
viec=$1
shift
case "$viec" in
  psql)
    [ "${NEON_GHI:-}" = 1 ] || export PGOPTIONS="-c default_transaction_read_only=on"
    exec psql "$NEON_DATABASE_URL" -v ON_ERROR_STOP=1 "$@"
    ;;
  dump) exec /usr/lib/postgresql/18/bin/pg_dump "$NEON_DATABASE_URL" "$@" ;;
  migrate)
    cd "$(dirname "$0")/.."
    DATABASE_URL="$NEON_DATABASE_URL" exec npm run db:migrate
    ;;
esac
