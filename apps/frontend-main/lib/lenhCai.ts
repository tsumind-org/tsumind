/**
 * Lệnh cài ngắn: `irm https://tsumind.com/win/<gói> | iex` và `curl -fsSL https://tsumind.com/linux/<gói> | sh`.
 * Nhiều gói nối bằng `+`; `list` là liệt kê gói.
 *
 * Địa chỉ này KHÔNG chứa bộ cài riêng: nó trả vài dòng gọi đúng `install.ps1` / `install.sh` đã công bố SHA-256 với tên
 * gói điền sẵn. Nhờ vậy chỉ có MỘT script phải rà và ghim khoá. Tên gói bị giới hạn ký tự trước khi vào script, còn gói
 * có thật hay không thì script gốc tự tra danh mục và báo lỗi tiếng Việt.
 */
const GOI = /^[a-z][a-z0-9-]+(?:\+[a-z][a-z0-9-]+){0,19}$/;

/** Script cho một địa chỉ ngắn; `null` khi hệ hoặc tên gói sai dạng (trả 404). */
export function scriptCai(he: string, goi: string): string | null {
  if (goi.length > 400 || !GOI.test(goi)) return null;
  const ten = goi.split('+').join(' ');
  if (he === 'win') {
    const thamSo = goi === 'list' ? '-List' : ten;
    return `& ([scriptblock]::Create((irm https://tsumind.com/install.ps1))) ${thamSo}\n`;
  }
  if (he === 'linux') {
    const thamSo = goi === 'list' ? '--list' : ten;
    // Bọc trong hàm: tải đứt giữa chừng thì shell không chạy một nửa script. Tải ra tệp trước để lỗi mạng làm lệnh hỏng
    // thật, thay vì `curl | sh` chạy một script rỗng rồi báo thành công.
    return `#!/bin/sh
set -eu
cai() {
  t="$(mktemp)"
  trap 'rm -f "$t"' EXIT
  curl -fsSL --proto '=https' --tlsv1.2 --retry 2 https://tsumind.com/install.sh -o "$t"
  sh "$t" "$@"
}
cai ${thamSo}
`;
  }
  return null;
}
