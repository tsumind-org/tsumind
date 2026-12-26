#!/usr/bin/env bash
#
# xoay-neon-api-key.sh - xoay NEON_API_KEY của Worker cron (phiếu XK-0001 nhóm B, HD7W mục 2), KHÔNG `wrangler login`.
#
#   ./scripts/xoay-neon-api-key.sh --kiem   # chỉ đọc: Worker có NEON_API_KEY/NEON_PROJECT_ID (tên), khoá mới đọc được project
#   ./scripts/xoay-neon-api-key.sh --dat    # đo khoá mới đọc được hạn mức ⇒ đặt NEON_API_KEY + NEON_PROJECT_ID vào Worker
#
# Khoá cũ (Personal key tạo 05/11/2026, không hạn) KHÔNG có trên máy - chỉ nằm trong secret Worker (chỉ ghi) ⇒ không tạo được
# khoá mới bằng API. Chủ dự án tạo khoá PROJECT-SCOPED (project của website) tên `canh-site-cron-YYYYMMDD` ở Neon Console rồi ghi
#   ~/.config/tsumind/neon-tsumind-chi-doc.env (600):  NEON_API_KEY=...   NEON_PROJECT_ID=...
# Thứ tự (ADR-0003 - chuyển trước, thu hồi sau): --dat ⇒ đợi một nhịp cron (5 phút) ⇒ khoá MỚI có "Last used", không có báo động
# "KHÔNG đọc được hạn mức Neon" ⇒ chủ dự án xoá khoá cũ ⇒ `so-han.py them` (xoay 90 ngày).
# KHÔNG in giá trị khoá ra màn hình/log.

set -euo pipefail

WORKER=tsumind-canh-site-cron
KHOA="$HOME/.config/tsumind/neon-tsumind-chi-doc.env"
MODE="${1:-}"
[[ $MODE == --kiem || $MODE == --dat ]] || { echo "dùng: $0 --kiem | --dat" >&2; exit 2; }

cd "$(dirname "$0")/.."
# Token Cloudflare lấy từ kho (ADR-0058): chưa có trong môi trường thì chạy lại chính script này dưới tsu-kv.
[ -n "${CLOUDFLARE_API_TOKEN:-}" ] ||
  exec tsu-kv --tai-khoan may-agent-ghi chay cloudflare-tsumind-workers -- "$PWD/scripts/$(basename "$0")" "$@"
CF="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts"
cf() { curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$@"; }

ten=$(cf "$CF/$WORKER/secrets" | jq -r '[.result[]?.name] | join(" ")')
for n in NEON_API_KEY NEON_PROJECT_ID; do
  [[ " $ten " == *" $n "* ]] && echo "✓ Worker $WORKER có $n" || echo "! Worker $WORKER THIẾU $n"
done

if [ ! -f "$KHOA" ]; then
  echo "✘ chưa có $KHOA - 👤 tạo khoá project-scoped rồi ghi tệp (xem đầu script)" >&2
  exit 1
fi
[ "$(stat -c %a "$KHOA")" = 600 ] || { echo "✘ $KHOA phải chmod 600" >&2; exit 1; }
set -a
. "$KHOA"
set +a
[ -n "${NEON_API_KEY:-}" ] && [ -n "${NEON_PROJECT_ID:-}" ] || { echo "✘ $KHOA thiếu NEON_API_KEY hoặc NEON_PROJECT_ID" >&2; exit 1; }

# Đúng lời gọi của canhHanMucNeon (infrastructure/canh-site-cron/src/index.ts): đọc project ⇒ có trường hạn mức.
tam=$(mktemp)
trap 'rm -f "$tam"' EXIT
ma=$(curl -sS -o "$tam" -w '%{http_code}' -H "Authorization: Bearer $NEON_API_KEY" -H 'accept: application/json' \
  "https://console.neon.tech/api/v2/projects/$NEON_PROJECT_ID")
ok=$(jq -r '.project.id != null and (.project | has("compute_time_seconds"))' "$tam" 2>/dev/null || echo false)
[ "$ma" = 200 ] && [ "$ok" = true ] || { echo "✘ khoá mới KHÔNG đọc được project (HTTP $ma) - không đặt gì" >&2; exit 1; }
echo "✓ khoá mới đọc được hạn mức project (HTTP 200)"

[ "$MODE" = --kiem ] && { echo "✔ --kiem: chỉ đọc, không đặt"; exit 0; }

dat() { # TÊN GIÁ-TRỊ-qua-biến (không in)
  printf '%s' "$2" | jq -Rs --arg n "$1" '{name: $n, text: ., type: "secret_text"}' |
    cf -X PUT -H 'content-type: application/json' --data-binary @- "$CF/$WORKER/secrets" |
    jq -e '.success' >/dev/null || { echo "✘ Worker $WORKER: PUT $1" >&2; exit 1; }
  echo "✓ Worker $WORKER: đặt $1"
}
dat NEON_PROJECT_ID "$NEON_PROJECT_ID"
dat NEON_API_KEY "$NEON_API_KEY"
echo "→ đợi một nhịp cron (≤ 5 phút): Neon Console khoá MỚI có 'Last used', không báo động; rồi 👤 xoá khoá cũ + so-han.py them"
