#!/bin/bash
# Xoay RELEASE_SIGNING_KEY trên Render: khoá cũ (công khai) vào RETIRED TRƯỚC, rồi khoá mới. Không in giá trị bí mật.
#
# Dùng (chủ dự án, XK1 05/12/2026): sinh khoá mới bằng
#   node services/content-service/scripts/genkey.js > ~/.config/tsumind/khoa-ky/release-<YYYY-MM>/key.env  (600)
# rồi:  ./scripts/xoay-khoa-phat-hanh.sh ~/.config/tsumind/khoa-ky/release-<YYYY-MM>/key.env
# Sau đó OWNER ký lại từng bản đang công bố (Trung tâm an ninh → "Ký lại", cần TOTP), rồi gỡ kid cũ khỏi RETIRED
# (khoá cũ coi như đã lộ - XK-0001). Token Render lấy từ kho (ADR-0058).
#
# Deploy lại khi lần trước đặt biến xong mà deploy hỏng:  ./scripts/xoay-khoa-phat-hanh.sh --deploy
#
# Gỡ kid cũ:  ./scripts/xoay-khoa-phat-hanh.sh --go-kid <kid>
#   Từ chối nếu kid là khoá đang ký, hoặc DB production còn bản phát hành ký bằng kid đó
#   (đếm qua bó `neon-tsumind` trong kho; không đọc được ⇒ dừng, không đoán).
set -euo pipefail; umask 077
KHO_BO="render-tsumind-tao-token" KHO_BIEN="RENDER_API_KEY"
. "$(dirname "$0")/token-kho.sh"
# `--fail` + `set -e`: một lệnh ghi hỏng là dừng trước khi đặt khoá kế tiếp và trước khi deploy.
S=https://api.render.com/v1/services/srv-da0buctbedkc73ae1kmg
rd() { curl -sS --fail -H "Authorization: Bearer $RENDER_API_KEY" -H 'accept: application/json' "$@"; }
J=$(rd "$S/env-vars?limit=100")
get() { printf '%s' "$J" | jq -j --arg k "$1" '.[]|select(.envVar.key==$k)|.envVar.value'; }
put() { jq -Rs '{value:.}' | rd -o /dev/null -w "PUT $1 %{http_code}\n" -X PUT -H 'content-type: application/json' --data-binary @- "$S/env-vars/$1"; }
deploy() {
  D=$(rd -X POST -H 'content-type: application/json' -d '{}' "$S/deploys" | jq -r .id); echo "deploy $D"
  for i in $(seq 1 90); do st=$(rd "$S/deploys/$D" | jq -r .status) || st="chưa rõ"; case $st in live|*failed|canceled|deactivated) break;; esac; sleep 10; done
  echo "$st"; [ "$st" = live ] || { echo "deploy CHƯA live: biến đã đổi nhưng production còn chạy bộ cũ - xem Render rồi chạy: $0 --deploy" >&2; return 1; }
}
if [ "${1:-}" = "--deploy" ]; then deploy; exit 0; fi
if [ "${1:-}" = "--go-kid" ]; then
  KID="${2:?thiếu kid cần gỡ}"
  [[ "$KID" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "kid không hợp lệ" >&2; exit 1; }
  CUR=$(get RELEASE_SIGNING_KEY_ID); [ -n "$CUR" ] || { echo "không đọc được khoá đang ký" >&2; exit 1; }
  [ "$KID" != "$CUR" ] || { echo "từ chối: $KID là khoá ĐANG ký" >&2; exit 1; }
  ( N=$(printf '%s\n' 'select count(*) from "ProjectRelease" where "signingKid" = :'"'"'kid'"'"';' \
      | env -u NEON_DATABASE_URL "$(dirname "$0")/neon.sh" psql -At -v kid="$KID") # luôn lấy chuỗi từ kho
    [[ "$N" =~ ^[0-9]+$ ]] || { echo "không đếm được bản phát hành" >&2; exit 1; }
    [ "$N" = 0 ] || { echo "từ chối: còn $N bản ký bằng $KID - ký lại trước" >&2; exit 1; }
    echo "DB: 0 bản ký bằng $KID" )
  RET=$(get RELEASE_SIGNING_KEYS_RETIRED)
  NEWRET=$(printf '%s' "$RET" | tr ',' '\n' | grep -v "^$KID:" | paste -sd, - || true)
  [ "$NEWRET" != "$RET" ] || { echo "$KID không có trong RETIRED - không đổi gì (lần trước deploy hỏng thì chạy: $0 --deploy)"; exit 0; }
  if [ -n "$NEWRET" ]; then printf '%s' "$NEWRET" | put RELEASE_SIGNING_KEYS_RETIRED
  else rd -o /dev/null -w "DELETE RELEASE_SIGNING_KEYS_RETIRED %{http_code}\n" -X DELETE "$S/env-vars/RELEASE_SIGNING_KEYS_RETIRED"; fi
  deploy; exit 0
fi
KEYFILE="${1:?thiếu đường dẫn key.env của khoá mới}"
[ -f "$KEYFILE" ] || { echo "không thấy $KEYFILE" >&2; exit 1; }
OLDKID=$(get RELEASE_SIGNING_KEY_ID); [ -n "$OLDKID" ]
# Khoá công khai cũ suy từ khoá riêng đang chạy - chỉ khoá CÔNG KHAI ra stdout.
OLDPUB=$(get RELEASE_SIGNING_KEY | node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{s=s.trim();const pem=/BEGIN/.test(s)?s:Buffer.from(s,"base64").toString();
const pub=require("crypto").createPublicKey(pem).export({type:"spki",format:"pem"});process.stdout.write(Buffer.from(pub).toString("base64"))})')
[ -n "$OLDPUB" ]
RET=$(get RELEASE_SIGNING_KEYS_RETIRED)
case ",$RET," in *",$OLDKID:"*) NEWRET="$RET";; *) NEWRET="${RET:+$RET,}$OLDKID:$OLDPUB";; esac
printf '%s' "$NEWRET" | put RELEASE_SIGNING_KEYS_RETIRED
trap 'echo "HỎNG GIỮA CHỪNG: khoá và kid trên Render có thể lệch nhau - CHẠY LẠI NGAY lệnh này, đừng deploy, đừng gộp PR" >&2' ERR
( set -a; . "$KEYFILE"; set +a
  printf '%s' "$RELEASE_SIGNING_KEY" | put RELEASE_SIGNING_KEY
  printf '%s' "$RELEASE_SIGNING_KEY_ID" | put RELEASE_SIGNING_KEY_ID )
trap - ERR
deploy
