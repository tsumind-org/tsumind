#!/bin/bash
# Chuyển ký bản kê phiên bản sang tsu-versions-2026b trên Render và GỠ tsu-versions-2026 khỏi JWKS (HD-0197, XK1).
# Khoá cũ nghi lộ nên KHÔNG vào VERSIONS_SIGNING_KEYS_RETIRED. Không in giá trị bí mật. CHỦ DỰ ÁN chạy:
#   ./scripts/chuyen-khoa-ban-ke.sh <tệp .env khoá 2026b> [--kiem]
# --kiem: chỉ đối chiếu, không ghi. Token Render lấy từ kho (ADR-0058).
set -euo pipefail; umask 077
KID=tsu-versions-2026b
X_MONG=6WL-wocmhJK_ULIwy9UUcedAKT5jJZ3tEIliytVk4q0 # khoá công khai đã công bố + app đã ghim (HD-0029)
KEYFILE="${1:?thiếu đường dẫn tệp .env của khoá $KID}"
[ -f "$KEYFILE" ] || { echo "không thấy $KEYFILE" >&2; exit 1; }
KHO_BO="render-tsumind-tao-token" KHO_BIEN="RENDER_API_KEY"
. "$(dirname "$0")/token-kho.sh"
set -a
# Ẩn stderr: tệp sai dạng làm bash in luôn nội dung khoá ("command not found").
{ . "$KEYFILE"; } 2>/dev/null || { echo "tệp khoá không đúng dạng KEY=VALUE" >&2; exit 1; }
set +a
KEY="${VERSIONS_SIGNING_KEY:-}"
[ -n "$KEY" ] || { echo "tệp khoá thiếu VERSIONS_SIGNING_KEY" >&2; exit 1; }
X=$(printf '%s' "$KEY" | node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{s=s.trim();const pem=/BEGIN/.test(s)?s:Buffer.from(s,"base64").toString();
const c=require("crypto");let k;try{k=c.createPrivateKey(pem)}catch{process.exit(2)}
if(k.asymmetricKeyType!=="ed25519")process.exit(2);process.stdout.write(c.createPublicKey(k).export({format:"jwk"}).x)})') ||
  { echo "TỪ CHỐI: VERSIONS_SIGNING_KEY không phải khoá RIÊNG Ed25519" >&2; exit 1; }
[ "$X" = "$X_MONG" ] || { echo "TỪ CHỐI: khoá trong tệp KHÔNG phải $KID (khoá công khai không khớp)" >&2; exit 1; }
echo "khoá khớp $KID"
S=https://api.render.com/v1/services/srv-da0buctbedkc73ae1kmg
rd() { curl -sS --fail-with-body -H "Authorization: Bearer $RENDER_API_KEY" -H 'accept: application/json' "$@"; }
put() { jq -Rs '{value:.}' | rd -o /dev/null -w "PUT $1 %{http_code}\n" -X PUT -H 'content-type: application/json' --data-binary @- "$S/env-vars/$1"; }
rd -o /dev/null "$S" && echo "token Render đọc được service"
[ "${2:-}" != "--kiem" ] || { echo "--kiem: không ghi gì"; exit 0; }
trap 'echo "LỖI giữa chừng: biến Render có thể mới đổi MỘT PHẦN - chạy lại script ngay, chưa gộp gì vào main" >&2' ERR
printf '%s' "$KEY" | put VERSIONS_SIGNING_KEY
printf '%s' "$KID" | put VERSIONS_SIGNING_KEY_ID
for v in VERSIONS_SIGNING_KEYS_NEXT VERSIONS_SIGNING_KEYS_RETIRED; do
  c=$(curl -sS -o /dev/null -w '%{http_code}' -X DELETE -H "Authorization: Bearer $RENDER_API_KEY" "$S/env-vars/$v")
  case $c in 204|404) echo "DELETE $v $c";; *) echo "DELETE $v lỗi $c" >&2; exit 1;; esac
done
D=$(rd -X POST -H 'content-type: application/json' -d '{}' "$S/deploys" | jq -r .id); echo "deploy $D"
st=; for _ in $(seq 1 90); do st=$(rd "$S/deploys/$D" | jq -r .status); case $st in live|*failed|canceled|deactivated) break;; esac; sleep 10; done
echo "deploy $D: $st"; [ "$st" = live ]
W=https://tsumind.com/.well-known/tsudev
# BFF giữ đệm vài phút: chờ tới khi JWKS chỉ còn khoá mới VÀ chữ ký bản kê mang kid mới.
for _ in $(seq 1 45); do
  K=$(curl -sS "$W/versions-jwks.json" | jq -r '[.keys[]|.kid+" "+.x]|join(",")' || true)
  H=$(curl -sS "$W/versions.json.sig" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(Buffer.from(s.split(".")[0],"base64url")).kid)}catch{}})' || true)
  [ "$K" = "$KID $X_MONG" ] && [ "$H" = "$KID" ] && break; sleep 20
done
echo "JWKS tsumind.com: ${K%% *}; kid chữ ký bản kê: $H"
[ "$K" = "$KID $X_MONG" ] && [ "$H" = "$KID" ]
