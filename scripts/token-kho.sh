# shellcheck shell=bash
# token-kho.sh - lấy token từ kho cho script gọi nó (ADR-0058). Dùng, trước mọi lệnh cần token:
#   KHO_BO="<bó> [<bó>...]" KHO_BIEN="<biến> [<biến>...]"
#   . "$(dirname "$0")/token-kho.sh"
# Biến nào chưa có trong môi trường thì chạy lại script đó dưới `tsu-kv`, giữ nguyên tham số và thư mục, không ghi đĩa.
# Chỉ chạy lại MỘT lần (TSU_KV_DA_CHAY_LAI): kho thiếu biến thì dừng, không lặp vô hạn.
kho_thieu=""
for kho_ten in $KHO_BIEN; do [ -n "${!kho_ten:-}" ] || kho_thieu="$kho_thieu $kho_ten"; done
if [ -n "$kho_thieu" ]; then
  if [ -n "${TSU_KV_DA_CHAY_LAI:-}" ]; then
    echo "✘ kho thiếu$kho_thieu (bó: $KHO_BO) - xem docs/cloudflare-tokens.md mục 4" >&2
    exit 1
  fi
  export TSU_KV_DA_CHAY_LAI=1
  # shellcheck disable=SC2086 # KHO_BO là danh sách tên bó
  exec tsu-kv --tai-khoan may-agent-ghi chay $KHO_BO -- "$(cd "$(dirname "$0")" && pwd)/$(basename "$0")" "$@"
fi
unset TSU_KV_DA_CHAY_LAI # script con (nếu có) được tự lấy bó của nó
case " $KHO_BIEN " in
  *" CLOUDFLARE_API_TOKEN "*)
    if [ "${CLOUDFLARE_ACCOUNT_ID:-}" != 9541f44e84433a32b013ec31bae14848 ]; then
      echo "✘ CLOUDFLARE_ACCOUNT_ID trống hoặc khác tài khoản ghim - không ghi gì" >&2
      exit 1
    fi
    ;;
esac
