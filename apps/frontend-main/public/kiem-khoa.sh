#!/bin/sh
# Kiểm tuyên bố khoá ký của tsumind.com bằng Sigstore. Cần cosign: https://docs.sigstore.dev
# Dùng: sh kiem-khoa.sh [tsumind|tsucwico] - không ghi tên là tsumind.
# Kiểm ĐÚNG tệp <tên>.json bạn đã tải về thư mục này; bó chữ ký tải vào thư mục tạm. Chỉ đọc, không cài gì.
# In "Verified OK" là đạt.
set -eu
goc=https://tsumind.com/.well-known/tsumind/key-continuity
ten="${1:-tsumind}"
# Danh tính chứng thư: đúng quy trình ký, đúng nhánh main. Ghi sẵn từng tên, không ghép từ tham số.
case "$ten" in
  tsumind) danh_tinh='https://github.com/tsumind-org/tsumind/.github/workflows/ky-tuyen-bo.yml@refs/heads/main' ;;
  tsucwico) danh_tinh='https://github.com/tsumind-org/tsucwico/.github/workflows/ky-tuyen-bo-lien-tuc-khoa.yml@refs/heads/main' ;;
  *)
    echo "không có tuyên bố Sigstore cho tên này - dùng: tsumind hoặc tsucwico" >&2
    exit 2
    ;;
esac
command -v cosign >/dev/null 2>&1 || {
  echo "cần cài cosign trước" >&2
  exit 1
}
[ -f "$ten.json" ] || {
  echo "chưa có $ten.json ở thư mục này - tải trước: curl -fsSLO $goc/$ten.json" >&2
  exit 1
}
t="$(mktemp -d)"
trap 'rm -rf "$t"' EXIT
curl -fsSL "$goc/$ten.json.sigstore.json" -o "$t/$ten.json.sigstore.json"
cosign verify-blob --bundle "$t/$ten.json.sigstore.json" \
  --certificate-identity "$danh_tinh" \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' \
  "$ten.json"
