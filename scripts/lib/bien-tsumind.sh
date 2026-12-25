# shellcheck shell=bash
# TM7 B4-b: biến dev `TSUDEV_*` đổi tên thành `TSUMIND_*`. (TMNC-EXCEPTION: tên biến cũ còn đọc)
# Tên cũ còn được đọc (khi tên mới trống) kèm một dòng cảnh báo trên stderr,
# để máy dev và lệnh đã ghi sẵn trong sổ tay không gãy im lặng. Bỏ hẳn tên cũ ở TM11.
# Chỉ dùng cho biến KHÔNG chứa bí mật (đường dẫn, cổng, cờ dev).
#
#   . "$ROOT/scripts/lib/bien-tsumind.sh"
#   tsumind_bien_cu PGDATA PGPORT        # đặt TSUMIND_PGDATA từ tên cũ nếu cần
tsumind_bien_cu() {
  local hau moi cu
  for hau in "$@"; do
    moi="TSUMIND_$hau"
    cu="TSUDEV_$hau" # TMNC-EXCEPTION: tên biến cũ còn đọc
    if [ -z "${!moi:-}" ] && [ -n "${!cu:-}" ]; then
      printf -v "$moi" '%s' "${!cu}"
      export "${moi?}"
      echo "[canh-bao] $cu đã đổi tên thành $moi (TM7) - tên cũ chỉ còn đọc tới TM11." >&2
    fi
  done
}
