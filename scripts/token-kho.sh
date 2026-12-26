# shellcheck shell=bash
# token-kho.sh - nạp bằng `. scripts/token-kho.sh` SAU khi đã đứng ở gốc repo. Bảo đảm có token Cloudflare nhóm `workers`
# của đúng tài khoản ghim: chưa có trong môi trường thì chạy lại script gọi nó dưới `tsu-kv` (ADR-0058), không ghi đĩa.
# Chỉ chạy lại MỘT lần (TSU_KV_DA_CHAY_LAI): kho thiếu biến thì dừng, không lặp vô hạn.
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  if [ -n "${TSU_KV_DA_CHAY_LAI:-}" ]; then
    echo "✘ bó cloudflare-tsumind-workers trong kho thiếu CLOUDFLARE_API_TOKEN - xem docs/cloudflare-tokens.md" >&2
    exit 1
  fi
  export TSU_KV_DA_CHAY_LAI=1
  exec tsu-kv --tai-khoan may-agent-ghi chay cloudflare-tsumind-workers -- "$PWD/scripts/$(basename "$0")" "$@"
fi
if [ "${CLOUDFLARE_ACCOUNT_ID:-}" != 9541f44e84433a32b013ec31bae14848 ]; then
  echo "✘ CLOUDFLARE_ACCOUNT_ID trống hoặc khác tài khoản ghim - không ghi gì" >&2
  exit 1
fi
