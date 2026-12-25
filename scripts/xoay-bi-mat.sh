#!/usr/bin/env bash
#
# xoay-bi-mat.sh - xoay bí mật nhóm A (phiếu XK-0001, ADR-0019) qua `_PREV`, KHÔNG `wrangler login`.
#
#   ./scripts/xoay-bi-mat.sh --kiem    # chỉ đọc: tên secret ở Worker + Render, có/thiếu (không giá trị)
#   ./scripts/xoay-bi-mat.sh --buoc1   # sinh khoá mới; Render: <TÊN>_PREV = giá trị ĐANG CHẠY, <TÊN> = mới; deploy
#   ./scripts/xoay-bi-mat.sh --buoc2   # Worker: <TÊN> = mới (sau khi Render đã live ở bước 1); gỡ secret đã chết
#   ./scripts/xoay-bi-mat.sh --buoc3   # Render: xoá mọi <TÊN>_PREV; deploy (sau khi đã đo bước 2)
#   ./scripts/xoay-bi-mat.sh --don-chet [--thu]   # gỡ biến/secret không còn mã nào đọc (CHET, CHET_RENDER); --thu = chỉ liệt kê
#
# Token tầng 1 (ADR-0003): ~/.config/tsumind/cloudflare-tsumind-workers.env, ~/.config/tsumind/render.env.
# Giá trị cũ lấy THẲNG từ Render API (tệp trên máy có thể lỗi thời - đo 05/12/2026), không qua tệp.
# Khoá mới: ~/.config/tsumind/keys/noi-bo.env (600) - bản gốc từ nay; KHÔNG in giá trị ra màn hình/log.
# Bên kiểm nhận `_PREV`: packages/auth (edge.ts, index.ts), identity-token, content-service (test xoayPrev.test.ts).
set -euo pipefail
umask 077

RENDER_SERVICE=srv-da0buctbedkc73ae1kmg
KEYS_DIR="$HOME/.config/tsumind/keys"
NEW_FILE="$KEYS_DIR/noi-bo.env"

# TÊN gốc | khoá ở Render (- = không có) | Worker:tên-secret ...
BANG=(
  "EDGE_SIGNING_KEY|EDGE_SIGNING_KEY|tsumind:EDGE_SIGNING_KEY tsumind-id:EDGE_SIGNING_KEY tsumind-canh-site-cron:EDGE_SIGNING_KEY"
  "EDGE_SIGNING_KEY_CONSOLE|EDGE_SIGNING_KEY_CONSOLE|tsumind-console:EDGE_SIGNING_KEY"
  "INTERNAL_IDENTITY_SECRET|INTERNAL_IDENTITY_SECRET|tsumind:INTERNAL_IDENTITY_SECRET"
  "INTERNAL_IDENTITY_SECRET_ID|INTERNAL_IDENTITY_SECRET_ID|tsumind-id:INTERNAL_IDENTITY_SECRET_ID"
  "INTERNAL_IDENTITY_SECRET_CONSOLE|INTERNAL_IDENTITY_SECRET_CONSOLE|tsumind-console:INTERNAL_IDENTITY_SECRET_CONSOLE"
  "INTERNAL_API_TOKEN|INTERNAL_API_TOKEN|tsumind:INTERNAL_API_TOKEN tsumind-canh-site-cron:INTERNAL_API_TOKEN"
  "RELEASE_INTEGRITY_TOKEN|RELEASE_INTEGRITY_TOKEN|tsumind-canh-site-cron:RELEASE_INTEGRITY_TOKEN"
  "NEXTAUTH_SECRET|-|tsumind:NEXTAUTH_SECRET tsumind-console:NEXTAUTH_SECRET tsumind-id:NEXTAUTH_SECRET"
)
# Secret không còn mã nào đọc (gỡ = xoay, rủi ro 0): Worker:tên
CHET=("tsudev-newsroom-cron:NEWSROOM_TICK_TOKEN" "tsumind-canh-site-cron:POST_VIEWS_TOKEN") # TMNC-EXCEPTION: tên Worker cũ còn trên Cloudflare
# Biến Render không còn mã nào đọc: storage-service và bộ đếm lượt xem gỡ 24/12/2026 (#779, #781, #782).
CHET_RENDER=(POST_VIEWS_TOKEN STORAGE_SERVICE_URL S3_MEDIA_BUCKET S3_MEDIA_PUBLIC_URL S3_MEDIA_ACCESS_KEY S3_MEDIA_SECRET_KEY)

set -a
# --don-chet chạy được khi máy không có token Cloudflare tầng 1: phần Worker khi đó chỉ nhắc, không làm.
CF_ENV="$HOME/.config/tsumind/cloudflare-tsumind-workers.env"
if [ -e "$CF_ENV" ] || [ "${1:-}" != --don-chet ]; then . "$CF_ENV"; fi
. "$HOME/.config/tsumind/render.env"
set +a
CF="https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID:-}/workers/scripts"
RD="https://api.render.com/v1/services/$RENDER_SERVICE"
cf() { curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$@"; }
rd() { curl -sS -H "Authorization: Bearer $RENDER_API_KEY" -H 'accept: application/json' "$@"; }

render_env_json() { rd "$RD/env-vars?limit=100"; }
render_get() { render_env_json | jq -j --arg k "$1" '.[] | select(.envVar.key == $k) | .envVar.value'; }
render_put() { # KEY (giá trị qua stdin)
  local body
  body=$(jq -Rs '{value: .}')
  rd -o /dev/null -w '%{http_code}' -X PUT -H 'content-type: application/json' --data-binary @- \
    "$RD/env-vars/$1" <<<"$body" | grep -qE '^2' || { echo "✘ Render PUT $1" >&2; exit 1; }
}
render_del() {
  local c
  c=$(rd -o /dev/null -w '%{http_code}' -X DELETE "$RD/env-vars/$1")
  [[ $c =~ ^2|404 ]] || { echo "✘ Render DELETE $1 ($c)" >&2; exit 1; }
}
render_deploy() {
  local id st i
  id=$(rd -X POST -H 'content-type: application/json' -d '{}' "$RD/deploys" | jq -r '.id')
  [ -n "$id" ] && [ "$id" != null ] || { echo "✘ Render không nhận lệnh deploy" >&2; exit 1; }
  echo "… Render deploy $id"
  for i in $(seq 1 90); do
    st=$(rd "$RD/deploys/$id" | jq -r '.status')
    case "$st" in
      live) echo "✓ Render live ($id)"; return 0 ;;
      build_failed | update_failed | canceled | deactivated) echo "✘ Render deploy $st" >&2; exit 1 ;;
    esac
    sleep 10
  done
  echo "✘ Render deploy quá 15 phút ($id, $st)" >&2
  exit 1
}
cf_put() { # WORKER TÊN (giá trị qua stdin)
  local body
  body=$(jq -Rs --arg n "$2" '{name: $n, text: ., type: "secret_text"}')
  cf -X PUT -H 'content-type: application/json' --data-binary @- "$CF/$1/secrets" <<<"$body" |
    jq -e '.success' >/dev/null || { echo "✘ Worker $1: PUT $2" >&2; exit 1; }
}
cf_del() {
  cf -X DELETE "$CF/$1/secrets/$2" | jq -e '.success or (.errors[0].code == 10056)' >/dev/null ||
    echo "! Worker $1: không xoá được $2 (có thể đã không còn)"
}
new_val() { sed -n "s/^$1=//p" "$NEW_FILE" | tr -d '\r\n'; }

case "${1:-}" in
  --kiem)
    names=$(render_env_json | jq -r '[.[].envVar.key] | join(" ")')
    for row in "${BANG[@]}"; do
      IFS='|' read -r ten rk ws <<<"$row"
      r="-"
      [ "$rk" = - ] || { [[ " $names " == *" $rk "* ]] && r="có" || r="THIẾU"; }
      p=$([[ " $names " == *" ${rk}_PREV "* ]] && echo " (+_PREV)" || true)
      echo "$ten: Render $r$p"
      for w in $ws; do
        s=$(cf "$CF/${w%%:*}/secrets" | jq -r '[.result[]?.name] | join(" ")')
        [[ " $s " == *" ${w#*:} "* ]] && echo "   $w có" || echo "   $w THIẾU"
      done
    done
    ;;
  --buoc1)
    mkdir -p "$KEYS_DIR" && chmod 700 "$KEYS_DIR"
    [ ! -s "$NEW_FILE" ] || { echo "✘ $NEW_FILE đã có - đang giữa một vòng xoay? Kiểm rồi dời tệp đi." >&2; exit 1; }
    : >"$NEW_FILE" && chmod 600 "$NEW_FILE"
    for row in "${BANG[@]}"; do
      IFS='|' read -r ten rk _ <<<"$row"
      printf '%s=%s\n' "$ten" "$(openssl rand -base64 48 | tr -d '\n/+=')" >>"$NEW_FILE"
      [ "$rk" = - ] && continue
      old=$(render_get "$rk")
      [ -n "$old" ] || { echo "✘ Render chưa có $rk - không đặt được _PREV" >&2; exit 1; }
      printf '%s' "$old" | render_put "${rk}_PREV"
      printf '%s' "$(new_val "$ten")" | render_put "$rk"
      unset old
      echo "✓ Render: ${rk}_PREV = đang chạy, $rk = mới"
    done
    render_deploy
    ;;
  --buoc2)
    [ -s "$NEW_FILE" ] || { echo "✘ thiếu $NEW_FILE - chạy --buoc1 trước" >&2; exit 1; }
    for row in "${BANG[@]}"; do
      IFS='|' read -r ten _ ws <<<"$row"
      v=$(new_val "$ten")
      [ ${#v} -ge 32 ] || { echo "✘ $ten mới ngắn hơn 32" >&2; exit 1; }
      for w in $ws; do
        printf '%s' "$v" | cf_put "${w%%:*}" "${w#*:}"
        echo "✓ Worker ${w%%:*}: ${w#*:} = mới (${#v} ký tự)"
      done
    done
    for d in "${CHET[@]}"; do cf_del "${d%%:*}" "${d#*:}" && echo "✓ Worker ${d%%:*}: gỡ ${d#*:}"; done
    ;;
  --buoc3)
    for row in "${BANG[@]}"; do
      IFS='|' read -r _ rk _ <<<"$row"
      [ "$rk" = - ] || { render_del "${rk}_PREV" && echo "✓ Render: xoá ${rk}_PREV"; }
    done
    render_deploy
    ;;
  --don-chet)
    names=$(render_env_json | jq -r '[.[].envVar.key] | join(" ")')
    [ -n "$names" ] || { echo "✘ không đọc được danh sách biến ở Render" >&2; exit 1; }
    for k in "${CHET_RENDER[@]}"; do
      [[ " $names " == *" $k "* ]] || { echo "- Render: $k không có"; continue; }
      # Còn mã đọc thì không xoá: tên có thể được dùng lại sau khi vào danh sách này.
      if git grep -qE "process\.env\.$k\b" -- apps services packages infrastructure; then
        echo "✘ $k còn mã đọc - không xoá" >&2; exit 1
      fi
      [ "${2:-}" = --thu ] && { echo "? Render: sẽ xoá $k"; continue; }
      render_del "$k" && echo "✓ Render: xoá $k"
    done
    # Dựng lại ngay: thiếu biến mà không khởi động được thì phải lộ lúc này, không phải ở lần gộp sau.
    [ "${2:-}" = --thu ] || render_deploy
    [ -n "${CLOUDFLARE_API_TOKEN:-}" ] || {
      echo "! Không có token Cloudflare: gỡ tay bằng wrangler secret delete: ${CHET[*]}"
      exit 0
    }
    for d in "${CHET[@]}"; do
      s=$(cf "$CF/${d%%:*}/secrets" | jq -r '[.result[]?.name] | join(" ")')
      [[ " $s " == *" ${d#*:} "* ]] || { echo "- Worker ${d%%:*}: ${d#*:} không có"; continue; }
      [ "${2:-}" = --thu ] && { echo "? Worker ${d%%:*}: sẽ gỡ ${d#*:}"; continue; }
      cf_del "${d%%:*}" "${d#*:}" && echo "✓ Worker ${d%%:*}: gỡ ${d#*:}"
    done
    ;;
  *)
    sed -n '3,9p' "$0"
    exit 2
    ;;
esac
