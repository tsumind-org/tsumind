#!/usr/bin/env bash
#
# bi-mat-nang-ban-ke.sh - bí mật nâng bản kê phiên bản RIÊNG từng sản phẩm (VR1, phiếu HD-0065).
#
#   ./scripts/bi-mat-nang-ban-ke.sh --kiem                       # chỉ đọc: sản phẩm có mục ở Render, bó trong kho, secret repo
#   ./scripts/bi-mat-nang-ban-ke.sh --dat <sp> <repo> <kênh,...> # sinh (nếu kho chưa có), đặt repo + Render, deploy
#   ./scripts/bi-mat-nang-ban-ke.sh --xoay <sp> <repo> <kênh,...> # như --dat nhưng LUÔN sinh bí mật mới (xoay)
#   ./scripts/bi-mat-nang-ban-ke.sh --deploy                     # chỉ deploy Render (sau nhiều lượt --dat --khong-deploy)
#
# Thêm `--khong-deploy` vào --dat/--xoay để gom nhiều sản phẩm rồi deploy một lần.
#
# Bản gốc: bó `versions-raise-<sp>` trong kho (biến `VERSIONS_RAISE_SECRET`), ghi bằng `tsu-kv ghi`, không có tệp. Render giữ CHỈ băm trong
# `VERSIONS_RAISE_TOKENS` (`<sp>:<sha256>[:<kênh>,...]`, cách nhau `;`); repo giữ bí mật ở secret `TSU_VERSIONS_TOKEN`
# của Environment `versions`. KHÔNG in giá trị bí mật ra màn hình/log. Thứ tự: repo TRƯỚC, Render SAU - khi mục Render
# có hiệu lực thì bí mật chung thôi nâng được sản phẩm đó (versionsRaiseAuth.ts bất biến 1), nên repo phải có bí mật mới sẵn.
# Token: Render từ kho (bó `render-tsumind-tao-token`), GitHub `GH_TOKEN=$(gh auth token --user tsumind-dev)`.
set -euo pipefail
umask 077

RENDER_SERVICE=srv-da0buctbedkc73ae1kmg
ORG=tsumind-org
KEY=VERSIONS_RAISE_TOKENS
PRODUCT_RE='^[a-z0-9][a-z0-9-]{1,39}$'
CHANNEL_RE='^[a-z][a-z0-9-]{1,23}$'

KHO_BO="render-tsumind-tao-token" KHO_BIEN="RENDER_API_KEY"
. "$(dirname "$0")/token-kho.sh"
RD="https://api.render.com/v1/services/$RENDER_SERVICE"
# Khoá Render qua --config từ process substitution (printf là builtin) - KHÔNG nằm trong đối số curl (ps, /proc).
rd() { curl -sS --config <(printf 'header = "Authorization: Bearer %s"\n' "$RENDER_API_KEY") -H 'accept: application/json' "$@"; }
gh_() { GH_TOKEN=$(gh auth token --user tsumind-dev) gh "$@"; }

render_get() { # KEY - duyệt mọi trang (cursor), không coi "không thấy ở trang 1" là rỗng
  local cur="" page n
  while :; do
    page=$(rd "$RD/env-vars?limit=100${cur:+&cursor=$cur}")
    jq -e 'type == "array"' <<<"$page" >/dev/null || { echo "✘ Render GET env-vars lỗi" >&2; exit 1; }
    if jq -e --arg k "$1" 'any(.[]; .envVar.key == $k)' <<<"$page" >/dev/null; then
      jq -j --arg k "$1" '.[] | select(.envVar.key == $k) | .envVar.value' <<<"$page"
      return 0
    fi
    n=$(jq 'length' <<<"$page")
    [ "$n" -ge 100 ] || return 0
    cur=$(jq -r '.[-1].cursor' <<<"$page")
  done
}
render_put() { # KEY (giá trị qua stdin)
  local body
  body=$(jq -Rs '{value: .}')
  rd -o /dev/null -w '%{http_code}' -X PUT -H 'content-type: application/json' --data-binary @- \
    "$RD/env-vars/$1" <<<"$body" | grep -qE '^2' || { echo "✘ Render PUT $1" >&2; exit 1; }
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
      build_failed | update_failed | pre_deploy_failed | canceled | deactivated) echo "✘ Render deploy $st" >&2; exit 1 ;;
    esac
    sleep 10
  done
  echo "✘ Render deploy quá 15 phút ($id, $st)" >&2
  exit 1
}

# Tách mục y như parseRaiseConfig của máy chủ: `;`, khoảng trắng, xuống dòng.
tach() { tr -s '; \t\r\n' '\n' | sed '/^$/d'; }
kv() { tsu-kv --tai-khoan may-agent-ghi "$@"; }
bo_cua() { echo "versions-raise-$1"; }
# Danh sách bó versions-raise-*. Kho lỗi thì DỪNG: coi lỗi là "chưa có" sẽ sinh bí mật mới đè bản đang dùng.
bo_co() {
  local ds
  ds=$(kv liet-ke) || { echo "✘ không đọc được kho" >&2; return 1; }
  awk -F'\t' '$1 ~ /^versions-raise-/ && $2 == "VERSIONS_RAISE_SECRET" {print $1}' <<<"$ds"
}

kiem() {
  local cur sp r
  cur=$(render_get "$KEY")
  echo "Render $KEY - sản phẩm có mục riêng (chỉ tên + kênh):"
  tach <<<"$cur" | awk -F: 'NF>=2 {print "  - " $1 (NF==3 ? " [" $3 "]" : " [mọi kênh]")}'
  if [ -n "$(render_get VERSIONS_RAISE_TOKEN)" ]; then echo "Render VERSIONS_RAISE_TOKEN (chung): CÓ"; else echo "Render VERSIONS_RAISE_TOKEN (chung): không"; fi
  echo "Bó trong kho:"
  bo_co | sed 's/^/  - /'
  for r in "$@"; do
    if gh_ api "repos/$ORG/$r/environments/versions/secrets" --jq '.secrets | map(.name) | join(",")' 2>/dev/null |
      grep -q TSU_VERSIONS_TOKEN; then echo "  $r: Environment versions có TSU_VERSIONS_TOKEN"; else echo "  $r: THIẾU"; fi
  done
}

dat() { # MODE SP REPO KÊNH
  local mode=$1 sp=$2 repo=$3 kenh=$4 bo ds_bo dai hash cur moi c
  [[ $sp =~ $PRODUCT_RE ]] || { echo "✘ mã sản phẩm sai khuôn: $sp" >&2; exit 2; }
  IFS=',' read -ra ds <<<"$kenh"
  [ ${#ds[@]} -gt 0 ] || { echo "✘ cần danh sách kênh (vd. github,scoop)" >&2; exit 2; }
  for c in "${ds[@]}"; do [[ $c =~ $CHANNEL_RE ]] || { echo "✘ kênh sai khuôn: $c" >&2; exit 2; }; done
  gh_ api "repos/$ORG/$repo/environments/versions" --jq .name >/dev/null 2>&1 ||
    { echo "✘ $ORG/$repo chưa có Environment versions" >&2; exit 1; }

  bo=$(bo_cua "$sp")
  ds_bo=$(bo_co) || exit 1
  if [ "$mode" = xoay ] || ! grep -qx "$bo" <<<"$ds_bo"; then
    [ "$mode" = xoay ] || echo "! kho chưa có $bo: sinh bí mật MỚI, thay bí mật $repo đang dùng (nếu có)"
    # Chỉ --xoay mới được đè giá trị đang có; --dat gặp bó đã tồn tại thì tsu-kv từ chối.
    local de=()
    [ "$mode" != xoay ] || de=(--ghi-de)
    openssl rand -base64 48 | tr '+/' '-_' | tr -d '=\n' |
      kv ghi "$bo" VERSIONS_RAISE_SECRET "${de[@]}" --ghi-chu "Nang ban ke $sp; han=khong"
  else
    echo "• dùng lại bí mật đã có của $sp (bó $bo)"
  fi
  # Giá trị chỉ nằm trong tiến trình con của tsu-kv: ra ngoài là độ dài và băm.
  read -r dai hash <<<"$(kv chay "$bo" -- bash -c 'printf "%s %s\n" "${#VERSIONS_RAISE_SECRET}" "$(printf %s "$VERSIONS_RAISE_SECRET" | sha256sum | cut -d" " -f1)"')"
  [ "${dai:-0}" -ge 32 ] && [[ $hash =~ ^[0-9a-f]{64}$ ]] || { echo "✘ bí mật ở bó $bo ngắn hơn 32 hoặc không đọc được" >&2; exit 1; }

  # 1) Repo TRƯỚC (giá trị qua stdin, không qua đối số dòng lệnh).
  GH_TOKEN=$(gh auth token --user tsumind-dev) kv chay "$bo" -- \
    bash -c 'printf %s "$VERSIONS_RAISE_SECRET" | gh secret set TSU_VERSIONS_TOKEN --env versions -R "$1"' _ "$ORG/$repo" >/dev/null
  echo "✓ $ORG/$repo: TSU_VERSIONS_TOKEN (Environment versions) đã đặt"

  # 2) Render: thay mục của sp, giữ nguyên mục khác.
  cur=$(render_get "$KEY")
  moi=$(tach <<<"$cur" | awk -F: -v sp="$sp" '$1 != sp')
  moi=$(printf '%s\n%s:%s:%s\n' "$moi" "$sp" "$hash" "$kenh" | sed '/^$/d' | paste -sd ';' -)
  # Repo đã giữ bí mật mới: Render lỗi ở đây ⇒ pipeline của sp gãy cho tới khi chạy lại - báo rõ.
  printf '%s' "$moi" | render_put "$KEY" ||
    { echo "✘ $repo ĐÃ có bí mật mới nhưng Render chưa nhận - chạy lại: $0 --dat $sp $repo $kenh" >&2; exit 1; }
  echo "✓ Render $KEY: mục $sp [$kenh] (chỉ băm)"
}

case "${1:-}" in
  --kiem) shift; kiem "$@" ;;
  --dat | --xoay)
    mode=${1#--}
    [ $# -ge 4 ] || { echo "Dùng: $0 $1 <sp> <repo> <kênh,...> [--khong-deploy]" >&2; exit 2; }
    dat "$mode" "$2" "$3" "$4"
    if [ "${5:-}" = --khong-deploy ]; then
      echo "! CHƯA deploy: bí mật mới của $2 chưa có hiệu lực, pipeline $3 sẽ 401 tới khi chạy: $0 --deploy"
    else
      render_deploy
    fi
    ;;
  --deploy) render_deploy ;;
  *) sed -n '3,16p' "$0"; exit 2 ;;
esac
