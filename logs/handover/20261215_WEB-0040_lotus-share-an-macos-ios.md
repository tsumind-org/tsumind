# PHIẾU WEBSITE CHÍNH - Lotus Share: đổi trạng thái nền tảng (gỡ macOS/iOS khỏi giao diện)

- **Mã phiếu**: WEB-0040
- **Từ**: `tsumind-org/lotus-share` (phiên CN2) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 15/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: đổi trạng thái nền tảng

## 1. Thông tin sản phẩm

| Trường                   | Giá trị                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| Tên hiển thị             | Lotus Share                                                                                             |
| Repo                     | `tsumind-org/lotus-share`                                                                               |
| Website sản phẩm         | `https://lotus.tsumind.com` - đã lên (thay đổi có hiệu lực khi PR đồng bộ quy ước 13.95.2 gộp + deploy) |
| Biểu tượng + màu bản sắc | `tokens/products/lotus` (không đổi; logo không đổi)                                                     |

## 2. Nền tảng và tải về (ADR-0009, ngoại lệ Lotus Share làm Linux song song)

| Nền tảng | Trạng thái hiển thị | Phiên bản + ngày | Kênh tải                                                                                                  |
| -------- | ------------------- | ---------------- | --------------------------------------------------------------------------------------------------------- |
| Windows  | Có                  | 26.11.1901       | `.exe` (Release), `scoop install tsumind/lotus-share`; winget `tsudev.LotusShare` còn chờ Microsoft duyệt |
| Android  | Có                  | 26.11.1901       | tệp `.apk` ký (Release)                                                                                   |
| Linux    | Có                  | 26.11.1901       | AppImage, `.tar.gz`, APT/RPM `pkg.tsumind.com`                                                            |

Website sản phẩm đã gỡ hết macOS, iOS (thẻ nền tảng, mục cài macOS, dòng `.dmg`, lệnh `brew`) theo HD-0180 / `PRODUCT_POLICY.md` 5.1
điểm 4a. Release + cask Homebrew đã phát hành giữ nguyên, chỉ không dẫn từ giao diện.

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ Lotus Share ở `/apps`: chỉ còn Windows, Android, Linux; bỏ macOS/iOS và lệnh `brew` nếu đang hiện.

## 4. Ghi chú phát hành ngắn

Không có phát hành mới.

## 5. Bài học rút ra khi làm website sản phẩm

- Bộ sinh "Cài bằng lệnh" (`website/scripts/cai-bang-lenh.mjs`) đọc catalog Homebrew ⇒ phải bỏ nguồn ở bộ sinh, không chỉ sửa JSON
  đầu ra (build sẽ sinh lại).

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `lotus.tsumind.com` - Windows, Android, Linux (macOS/iOS chỉ còn trong chữ ghi chú).
- **Đã cập nhật**: không cần sửa - `ecosystem.ts` đã `platforms: ['windows', 'android', 'linux']`; `/apps` production không có macOS/iOS
  ở thẻ Lotus Share và không có lệnh `brew` (Homebrew không bao giờ hiện, HD-0193).
- **Ngày**: 15/12/2026
