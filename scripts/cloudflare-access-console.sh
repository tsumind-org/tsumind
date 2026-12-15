#!/usr/bin/env bash
#
# cloudflare-access-console.sh - dựng Cloudflare Access (Zero Trust Free) cho console.tsumind.com (+ console.tsudev.com cũ)
# (CONTROL_PLANE.md lớp L1, ADR-0005, phiếu 20261126-CP1 phase CP2). Chạy lại nhiều lần vẫn an toàn:
# thứ đã có thì giữ, danh sách email của policy thì đồng bộ theo tệp.
#
# Cần (KHÔNG commit, quyền 600), trong <CFG> = ~/.config/tsumind nếu có tệp token ở đó, không thì ~/.config/tsudev
# (TM-L chuyển thư mục; dự phòng tên cũ tới TM11):
#   <CFG>/cloudflare-access.env   CLOUDFLARE_ACCESS_TOKEN=<token API>
#       quyền token (Account): "Access: Organizations, Identity Providers, and Groups: Edit",
#                              "Access: Apps and Policies: Edit"
#   <CFG>/console-access-emails.txt   mỗi dòng một email được vào console. (KHÔNG dùng đuôi tên miền)
# Account ID GHIM trong script (phiếu TK1 - không phải bí mật; trước đây đọc từ cloudflare.env, tệp token đã hết hạn).
# Ghi đè bằng biến môi trường CLOUDFLARE_ACCOUNT_ID khi cần.
#
# Ghi ra: <CFG>/keys/console-access.env (600)
#   CF_ACCESS_TEAM_DOMAIN=<team>.cloudflareaccess.com
#   CF_ACCESS_AUD_CONSOLE=<AUD tag>
#
# Cách dùng:
#   ./scripts/cloudflare-access-console.sh            # xem trước (chỉ đọc)
#   ./scripts/cloudflare-access-console.sh --ap-dung  # tạo/cập nhật
#   ./scripts/cloudflare-access-console.sh --ap-dung --team tsudev
#
# ⚠️ PUT ứng dụng Access THAY toàn bộ ứng dụng (phiếu LO-0042, 15/12/2026): bản cũ gửi thân dựng mới không có
# `destinations` ⇒ tên miền thứ hai rơi khỏi Access. Nay ĐỌC-SỬA-GHI qua `scripts/access_app_body.py` (giữ
# destinations, policies, AUD) rồi GET lại đối chiếu - lệch là thoát 1.
set -euo pipefail

APPLY=0
TEAM=tsudev
DOMAIN=console.tsumind.com
while [ $# -gt 0 ]; do
  case "$1" in
    --ap-dung) APPLY=1 ;;
    --team) TEAM="$2"; shift ;;
    --domain) DOMAIN="$2"; shift ;;
    *) echo "Tham số lạ: $1" >&2; exit 2 ;;
  esac
  shift
done

# Tài khoản Cloudflare của hệ (zone tsudev.com/tsumind.com, Worker tsudev*). Sai tài khoản thì API báo lỗi thay vì
# ghi nhầm - đúng tinh thần "ghim định danh tài khoản trong repo".
ACCOUNT_PINNED=9541f44e84433a32b013ec31bae14848
CFG=~/.config/tsumind
[ -f "$CFG/cloudflare-access.env" ] || CFG=~/.config/tsudev
# Tệp thiếu/không đọc được: KHÔNG để `pipefail` + `set -e` thoát im lặng mã 2 (lỗi cũ) - trả rỗng rồi báo rõ bên dưới.
val() { [ -r "$1" ] || return 0; { grep -E "^$2=" "$1" 2>/dev/null || true; } | head -1 | cut -d= -f2- | tr -d ' \r\n"'; }
# Ưu tiên biến môi trường (chạy qua kho bí mật: `tsu-kv chay <bo> -- ./scripts/cloudflare-access-console.sh`, ADR-0007).
TOKEN=${CLOUDFLARE_ACCESS_TOKEN:-$(val "$CFG/cloudflare-access.env" CLOUDFLARE_ACCESS_TOKEN)}
ACCOUNT=${CLOUDFLARE_ACCOUNT_ID:-$ACCOUNT_PINNED}
EMAILS_FILE="$CFG/console-access-emails.txt"
[ -n "$TOKEN" ] || { echo "Thiếu CLOUDFLARE_ACCESS_TOKEN (biến môi trường hoặc $CFG/cloudflare-access.env)" >&2; exit 1; }
[[ "$ACCOUNT" =~ ^[0-9a-f]{32}$ ]] || { echo "CLOUDFLARE_ACCOUNT_ID không hợp lệ" >&2; exit 1; }
[ -s "$EMAILS_FILE" ] || { echo "Thiếu $EMAILS_FILE (mỗi dòng một email)" >&2; exit 1; }
chmod 600 "$EMAILS_FILE"
[ -f "$CFG/cloudflare-access.env" ] && chmod 600 "$CFG/cloudflare-access.env"

API="https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/access"
# cf <METHOD> <đường> [thân JSON] - in JSON trả về; token đi qua header từ tệp tạm, không lên dòng lệnh của tiến trình khác.
HDR=$(mktemp); trap 'rm -f "$HDR"' EXIT; chmod 600 "$HDR"
printf 'Authorization: Bearer %s\n' "$TOKEN" > "$HDR"
cf() { curl -sS -X "$1" -H @"$HDR" -H 'Content-Type: application/json' "$API$2" ${3:+--data "$3"}; }
ok() { python3 -c 'import json,sys;d=json.load(sys.stdin);sys.exit(0 if d.get("success") else 1)'; }
err() { python3 -c 'import json,sys;d=json.load(sys.stdin);print("; ".join(str(e.get("code"))+" "+e.get("message","") for e in d.get("errors",[])))'; }
jq_() { python3 -c "import json,sys;d=json.load(sys.stdin);$1"; }

echo "== Tổ chức Zero Trust"
ORG=$(cf GET /organizations)
if echo "$ORG" | ok && [ "$(echo "$ORG" | jq_ 'print(bool(d.get("result")))')" = True ]; then
  TEAM_DOMAIN=$(echo "$ORG" | jq_ 'print(d["result"]["auth_domain"])')
  echo "  có sẵn: $TEAM_DOMAIN"
else
  TEAM_DOMAIN="$TEAM.cloudflareaccess.com"
  echo "  chưa có ($(echo "$ORG" | err)) - sẽ tạo $TEAM_DOMAIN"
  if [ $APPLY = 1 ]; then
    R=$(cf POST /organizations "{\"name\":\"TsuMIND\",\"auth_domain\":\"$TEAM_DOMAIN\",\"session_duration\":\"24h\"}")
    echo "$R" | ok || { echo "  LỖI tạo tổ chức: $(echo "$R" | err)"; echo "  ⇒ chọn gói Free + team name trên dash.cloudflare.com → Zero Trust, rồi chạy lại." >&2; exit 1; }
  fi
fi

echo "== Phương thức đăng nhập: mã một lần qua thư (One-time PIN)"
IDPS=$(cf GET /identity_providers)
OTP=$(echo "$IDPS" | jq_ 'print(next((i["id"] for i in d.get("result") or [] if i.get("type")=="onetimepin"),""))')
if [ -z "$OTP" ] && [ $APPLY = 1 ]; then
  R=$(cf POST /identity_providers '{"name":"Mã một lần qua thư","type":"onetimepin","config":{}}')
  echo "$R" | ok || { echo "  LỖI: $(echo "$R" | err)" >&2; exit 1; }
  OTP=$(echo "$R" | jq_ 'print(d["result"]["id"])')
fi
echo "  ${OTP:-(sẽ tạo)}"

echo "== Ứng dụng Access $DOMAIN (self-hosted, phủ CẢ tên miền kể cả /api)"
HELPER="$(dirname "$0")/access_app_body.py"
APPS=$(cf GET "/apps?per_page=100")
# GET lỗi mà coi như "chưa có ứng dụng" ⇒ --ap-dung POST ứng dụng trùng. Dừng hẳn.
echo "$APPS" | ok || { echo "  LỖI liệt kê ứng dụng: $(echo "$APPS" | err)" >&2; exit 1; }
# Tìm theo `domain` HOẶC theo `destinations` - ứng dụng có thể mang domain chính là tên miền còn lại.
APP_ID=$(echo "$APPS" | python3 -c '
import json, sys
dom = sys.argv[1]
d = json.load(sys.stdin)
for a in d.get("result") or []:
    uris = [x.get("uri") for x in a.get("destinations") or [] if isinstance(x, dict)]
    if a.get("domain") == dom or dom in uris:
        print(a["id"])
' "$DOMAIN")
# Hai ứng dụng cùng khớp (mỗi tên miền một ứng dụng) ⇒ không tự chọn - người vận hành gộp trên Zero Trust trước.
[ "$(printf '%s' "$APP_ID" | grep -c .)" -le 1 ] || { echo "  ⛔ Nhiều ứng dụng Access khớp $DOMAIN - gộp tay rồi chạy lại." >&2; exit 1; }
if [ -n "$APP_ID" ]; then
  BEFORE=$(cf GET "/apps/$APP_ID")
  echo "$BEFORE" | ok || { echo "  LỖI đọc ứng dụng: $(echo "$BEFORE" | err)" >&2; exit 1; }
else
  BEFORE='{}'
fi
BODY=$(echo "$BEFORE" | python3 -I "$HELPER" body "$DOMAIN" "$OTP")
echo "  đích sau khi ghi: $(echo "$BODY" | jq_ 'print(", ".join(x["uri"] for x in d["destinations"]))')"
if [ $APPLY = 1 ]; then
  if [ -n "$APP_ID" ]; then R=$(cf PUT "/apps/$APP_ID" "$BODY"); else R=$(cf POST /apps "$BODY"); fi
  echo "$R" | ok || { echo "  LỖI ứng dụng: $(echo "$R" | err)" >&2; exit 1; }
  APP_ID=$(echo "$R" | jq_ 'print(d["result"]["id"])')
  AFTER=$(cf GET "/apps/$APP_ID")
  echo "$AFTER" | ok || { echo "  ⛔ Đã ghi nhưng không đọc lại được ứng dụng: $(echo "$AFTER" | err) - kiểm ngay trên Zero Trust." >&2; exit 1; }
  printf '{"before":%s,"after":%s}' "$BEFORE" "$AFTER" | python3 -I "$HELPER" verify "$DOMAIN" \
    || { echo "  ⛔ Ứng dụng sau khi ghi LỆCH trước khi ghi - kiểm ngay trên Zero Trust (trạm điều hành có thể hở)." >&2; exit 1; }
  AUD=$(echo "$AFTER" | jq_ 'print(d["result"]["aud"])')
  echo "  id ${APP_ID:0:8}…, có AUD, đã đối chiếu destinations/AUD/policy"
else
  echo "  ${APP_ID:-(sẽ tạo)}"
fi

echo "== Policy Allow theo danh sách email ($(grep -c . "$EMAILS_FILE") email)"
POL=$(python3 - "$EMAILS_FILE" <<'EOF'
import json, re, sys
emails = [l.strip().lower() for l in open(sys.argv[1]) if l.strip() and not l.startswith('#')]
bad = [e for e in emails if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", e)]
if bad or not emails:
    sys.exit("email hỏng hoặc danh sách rỗng")
print(json.dumps({"name": "Người điều hành (danh sách email)", "decision": "allow", "precedence": 1,
                  "include": [{"email": {"email": e}} for e in emails], "session_duration": "24h"}))
EOF
)
if [ $APPLY = 1 ]; then
  PS=$(cf GET "/apps/$APP_ID/policies")
  PID=$(echo "$PS" | jq_ 'print(next((p["id"] for p in d.get("result") or [] if p.get("decision")=="allow"),""))')
  if [ -n "$PID" ]; then R=$(cf PUT "/apps/$APP_ID/policies/$PID" "$POL"); else R=$(cf POST "/apps/$APP_ID/policies" "$POL"); fi
  echo "$R" | ok || { echo "  LỖI policy: $(echo "$R" | err)" >&2; exit 1; }
  echo "  đã đồng bộ"
  OUT="$CFG/keys/console-access.env"
  ( umask 177; printf 'CF_ACCESS_TEAM_DOMAIN=%s\nCF_ACCESS_AUD_CONSOLE=%s\n' "$TEAM_DOMAIN" "$AUD" > "$OUT" )
  echo "== Ghi $OUT (600). Kiểm: mở https://$DOMAIN ở cửa sổ ẩn danh ⇒ màn đăng nhập của Cloudflare Access."
else
  echo "(xem trước - thêm --ap-dung để ghi)"
fi
