#!/bin/sh
# Kiểm tuyên bố khoá ký của tsumind.com bằng Sigstore. Cần cosign: https://docs.sigstore.dev
# Kiểm ĐÚNG tệp tsumind.json bạn đã tải về thư mục này; bó chữ ký tải vào thư mục tạm. Chỉ đọc, không cài gì.
# In "Verified OK" là đạt.
set -eu
goc=https://tsumind.com/.well-known/tsumind/key-continuity
command -v cosign >/dev/null 2>&1 || {
  echo "cần cài cosign trước" >&2
  exit 1
}
[ -f tsumind.json ] || {
  echo "chưa có tsumind.json ở thư mục này - tải trước: curl -fsSLO $goc/tsumind.json" >&2
  exit 1
}
t="$(mktemp -d)"
trap 'rm -rf "$t"' EXIT
curl -fsSL "$goc/tsumind.json.sigstore.json" -o "$t/tsumind.json.sigstore.json"
# Danh tính chứng thư: đúng quy trình ký, đúng nhánh main.
cosign verify-blob --bundle "$t/tsumind.json.sigstore.json" \
  --certificate-identity 'https://github.com/tsumind-org/tsumind/.github/workflows/ky-tuyen-bo.yml@refs/heads/main' \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' \
  tsumind.json
