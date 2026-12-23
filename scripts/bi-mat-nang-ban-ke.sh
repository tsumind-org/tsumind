#!/usr/bin/env bash
#
# bi-mat-nang-ban-ke.sh - bí mật nâng bản kê phiên bản RIÊNG từng sản phẩm (VR1, phiếu HD-0065).
#
#   ./scripts/bi-mat-nang-ban-ke.sh --kiem                       # chỉ đọc: sản phẩm có mục ở Render, tệp gốc, secret repo
#   ./scripts/bi-mat-nang-ban-ke.sh --dat <sp> <repo> <kênh,...> # sinh (nếu chưa có tệp gốc), đặt repo + Render, deploy
#   ./scripts/bi-mat-nang-ban-ke.sh --xoay <sp> <repo> <kênh,...> # như --dat nhưng LUÔN sinh bí mật mới (xoay)
#   ./scripts/bi-mat-nang-ban-ke.sh --deploy                     # chỉ deploy Render (sau nhiều lượt --dat --khong-deploy)
#
# Thêm `--khong-deploy` vào --dat/--xoay để gom nhiều sản phẩm rồi deploy một lần.
#
# Bản gốc: ~/.config/tsumind/versions-raise-<sp>.env (600, `VERSIONS_RAISE_SECRET=`). Render giữ CHỈ băm trong
# `VERSIONS_RAISE_TOKENS` (`<sp>:<sha256>[:<kênh>,...]`, cách nhau `;`); repo giữ bí mật ở secret `TSU_VERSIONS_TOKEN`
# của Environment `versions`. KHÔNG in giá trị bí mật ra màn hình/log. Thứ tự: repo TRƯỚC, Render SAU - khi mục Render
# có hiệu lực thì bí mật chung thôi nâng được sản phẩm đó (versionsRaiseAuth.ts bất biến 1), nên repo phải có bí mật mới sẵn.
# Token: ~/.config/tsumind/render.env (tầng 1), GitHub qua `gh` (tên mới trước, tên cũ sau - HD-0249).
set -euo pipefail
umask 077

RENDER_SERVICE=srv-da0buctbedkc73ae1kmg
ORG=tsumind-org
CFG_DIR="$HOME/.config/tsumind"
KEY=VERSIONS_RAISE_TOKENS
PRODUCT_RE='^[a-z0-9][a-z0-9-]{1,39}$'
CHANNEL_RE='^[a-z][a-z0-9-]{1,23}$'

set -a
. "$CFG_DIR/render.env"
set +a
RD="https://api.render.com/v1/services/$RENDER_SERVICE"
# Khoá Render qua --config từ process substitution (printf là builtin) - KHÔNG nằm trong đối số curl (ps, /proc).
rd() { curl -sS --config <(printf 'header = "Authorization: Bearer %s"\n' "$RENDER_API_KEY") -H 'accept: application/json' "$@"; }
gh_() { GH_TOKEN=$(gh auth token --user tsumind-dev 2>/dev/null || gh auth token --user tsumind-tsudev) gh "$@"; }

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
tep_goc() { echo "$CFG_DIR/versions-raise-$1.env"; }
bi_mat() { sed -n 's/^VERSIONS_RAISE_SECRET=//p' "$(tep_goc "$1")" | tr -d '\r\n'; }

kiem() {
  local cur sp r
  cur=$(render_get "$KEY")
  echo "Render $KEY - sản phẩm có mục riêng (chỉ tên + kênh):"
  tach <<<"$cur" | awk -F: 'NF>=2 {print "  - " $1 (NF==3 ? " [" $3 "]" : " [mọi kênh]")}'
  if [ -n "$(render_get VERSIONS_RAISE_TOKEN)" ]; then echo "Render VERSIONS_RAISE_TOKEN (chung): CÓ"; else echo "Render VERSIONS_RAISE_TOKEN (chung): không"; fi
  echo "Tệp gốc:"
  for f in "$CFG_DIR"/versions-raise-*.env; do
    [ -e "$f" ] || continue
    echo "  - $(basename "$f") quyền $(stat -c %a "$f")"
  done
  for r in "$@"; do
    if gh_ api "repos/$ORG/$r/environments/versions/secrets" --jq '.secrets | map(.name) | join(",")' 2>/dev/null |
      grep -q TSU_VERSIONS_TOKEN; then echo "  $r: Environment versions có TSU_VERSIONS_TOKEN"; else echo "  $r: THIẾU"; fi
  done
}

dat() { # MODE SP REPO KÊNH
  local mode=$1 sp=$2 repo=$3 kenh=$4 f hash cur moi c
  [[ $sp =~ $PRODUCT_RE ]] || { echo "✘ mã sản phẩm sai khuôn: $sp" >&2; exit 2; }
  IFS=',' read -ra ds <<<"$kenh"
  [ ${#ds[@]} -gt 0 ] || { echo "✘ cần danh sách kênh (vd. github,scoop)" >&2; exit 2; }
  for c in "${ds[@]}"; do [[ $c =~ $CHANNEL_RE ]] || { echo "✘ kênh sai khuôn: $c" >&2; exit 2; }; done
  gh_ api "repos/$ORG/$repo/environments/versions" --jq .name >/dev/null 2>&1 ||
    { echo "✘ $ORG/$repo chưa có Environment versions" >&2; exit 1; }

  f=$(tep_goc "$sp")
  if [ "$mode" = xoay ] || [ ! -s "$f" ]; then
    printf 'VERSIONS_RAISE_SECRET=%s\n' "$(openssl rand -base64 48 | tr '+/' '-_' | tr -d '=\n')" >"$f.moi"
    chmod 600 "$f.moi"
    mv -f "$f.moi" "$f"
    echo "✓ sinh bí mật mới cho $sp ($(basename "$f"), 600)"
  else
    echo "• dùng lại bí mật đã có của $sp ($(basename "$f"))"
  fi
  [ "$(bi_mat "$sp" | wc -c)" -ge 32 ] || { echo "✘ bí mật trong $(basename "$f") ngắn hơn 32" >&2; exit 1; }
  hash=$(bi_mat "$sp" | tr -d '\n' | sha256sum | cut -d' ' -f1)

  # 1) Repo TRƯỚC (giá trị qua stdin, không qua đối số dòng lệnh).
  bi_mat "$sp" | gh_ secret set TSU_VERSIONS_TOKEN --env versions -R "$ORG/$repo" >/dev/null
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
