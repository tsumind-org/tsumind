#!/usr/bin/env bash
# neon.sh - thao tác DB production bằng chuỗi kết nối ở bó `neon-tsumind` trong kho (ADR-0058), không in chuỗi đó.
#
#   ./scripts/neon.sh psql -c 'select 1'      # phiên mặc định CHỈ ĐỌC; ghi: đặt NEON_GHI=1
#   ./scripts/neon.sh dump -Fc -f <tệp>       # pg_dump 18 (Neon chạy Postgres 18, bản cũ hơn bị từ chối)
#   ./scripts/neon.sh migrate                 # npm run db:migrate lên production - chỉ khi chủ dự án đã duyệt
set -euo pipefail
umask 077 # tệp dump có dữ liệu cá nhân
case "${1:-}" in psql | dump | migrate) ;; *) sed -n '2,6p' "$0"; exit 2 ;; esac
KHO_BO="neon-tsumind" KHO_BIEN="NEON_DATABASE_URL"
. "$(dirname "$0")/token-kho.sh"
viec=$1
shift
# Tách chuỗi thành biến PG*: mật khẩu không nằm trong đối số (ps), và tham số lạ trong chuỗi không đè được chế độ chỉ đọc.
[[ $NEON_DATABASE_URL =~ ^postgres(ql)?://([^:/@]+):([^@/]+)@([a-z0-9.-]+\.neon\.tech)/([A-Za-z0-9_]+)(\?.*)?$ ]] &&
  [[ ${BASH_REMATCH[2]}${BASH_REMATCH[3]} != *%* ]] || { echo "✘ chuỗi kết nối Neon sai khuôn - dừng" >&2; exit 1; }
export PGUSER="${BASH_REMATCH[2]}" PGPASSWORD="${BASH_REMATCH[3]}" PGHOST="${BASH_REMATCH[4]}" PGDATABASE="${BASH_REMATCH[5]}"
export PGSSLMODE=verify-full PGSSLROOTCERT=system
unset PGOPTIONS PGHOSTADDR PGPORT PGSERVICE
case "$viec" in
  psql)
    [ "${NEON_GHI:-}" = 1 ] || export PGOPTIONS="-c default_transaction_read_only=on"
    exec psql -X -v ON_ERROR_STOP=1 "$@"
    ;;
  dump) exec /usr/lib/postgresql/18/bin/pg_dump "$@" ;;
  migrate)
    cd "$(dirname "$0")/.."
    DATABASE_URL="$NEON_DATABASE_URL" exec npm run db:migrate
    ;;
esac
