# PHIẾU WEBSITE CHÍNH - TsuFiles: chỉ còn Windows (gỡ Linux/macOS tạm dừng)

- **Mã phiếu**: WEB-0026
- **Từ**: `tsumind-org/tsufiles` (phiên REL1 R2f) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 11/12/2026
- **Trạng thái**: ĐÃ XONG (13/12/2026, không cần đổi mã)
- **Sự kiện**: đổi thông tin (danh sách nền tảng)

## 1. Thông tin sản phẩm

| Trường                   | Giá trị                                                      |
| ------------------------ | ------------------------------------------------------------ |
| Tên hiển thị             | TsuFiles                                                     |
| Repo                     | `tsumind-org/tsufiles`                                       |
| Website sản phẩm         | `https://files.tsumind.com`                                  |
| Ảnh đại diện             | `https://files.tsumind.com/og-image.png` (không đổi đợt này) |
| Biểu tượng + màu bản sắc | `tokens/products/files` (không đổi; logo SVG từ WEB-0022)    |

## 2. Nền tảng và tải về

Chỉ hiển thị **Windows** (10/11, x64; Scoop `tsumind/tsufiles`). Gỡ mọi dòng Linux/macOS của thẻ TsuFiles (`PRODUCT_POLICY.md` 5.1
điểm 4a, HD-0182). Bản kê phiên bản vẫn giữ `paused: true` cho linux/macos - không đổi.

## 3. Việc cần làm trên `tsumind.com`

- [x] Gỡ nền tảng đã dừng (Linux, macOS, lệnh APT/DNF/Homebrew nếu có) khỏi thẻ TsuFiles ở `/apps`.
- [x] Chờ website sản phẩm deploy xong (PR HD-0182 của tsufiles gộp, job "Deploy production" xanh) rồi mới đối chiếu `/tai-ve/`.

## 4. Ghi chú phát hành ngắn

Không có bản app mới trong phiếu này (bản kế: REL1 R5).

## 5. Bài học rút ra khi làm website sản phẩm

- Cổng `check-nen-tang-dung.py` chỉ bắt câu có chữ "tạm dừng"; lệnh `brew`/`apt` và nút "Hệ khác" đứng riêng phải rà tay.
- Khối "Cài bằng lệnh" sinh từ một mảng nền tảng duy nhất thì bỏ nền tảng chỉ sửa một chỗ (và build đỡ tải catalog thừa).

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: production `/apps` 13/12: thẻ TsuFiles chỉ `Windows`, chỉ lệnh `scoop install tsumind/tsufiles`; không còn dòng Linux/macOS/APT/DNF/Homebrew; `files.tsumind.com` 200
- **Đã cập nhật**: không cần đổi mã: `ecosystem.ts` `platforms: ['windows']` từ #580 (HD-0193)
- **Ngày**: 13/12/2026
