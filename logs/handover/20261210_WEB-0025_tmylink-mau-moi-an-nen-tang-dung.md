# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: màu bản sắc mới, chỉ còn Windows và Android

- **Mã phiếu**: WEB-0025
- **Từ**: `TsuTmyLINK/tsutmylink` (agent-tsutmylink) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 23:30 10/12/2026
- **Trạng thái**: ĐÓNG (11/12/2026)
- **Sự kiện**: đổi thông tin (màu bản sắc, ảnh OG, danh sách nền tảng)

## 1. Thông tin sản phẩm

| Trường                   | Giá trị                                                                      |
| ------------------------ | ---------------------------------------------------------------------------- |
| Tên hiển thị             | Tsu Tmy LINK                                                                 |
| Repo                     | `TsuTmyLINK/tsutmylink`                                                      |
| Website sản phẩm         | `https://tmylink.tsumind.com`                                                |
| Ảnh đại diện             | `https://tmylink.tsumind.com/og-image.png` (1200×630, đổi cùng đợt này)      |
| Biểu tượng + màu bản sắc | `tokens/products/tmylink` bản bộ quy ước >= 13.77.0 (xanh coban + vàng nắng) |

## 2. Nền tảng và tải về

Chỉ hiển thị **Windows** và **Android**. Gỡ mọi dòng Linux/macOS/iOS của thẻ này (`PRODUCT_POLICY.md` 5.1 điểm 4a).

## 3. Việc cần làm trên `tsumind.com`

- [x] Đồng bộ lớp màu `tmylink` mới cho thẻ `/apps`; lấy lại ảnh OG nếu có chép.
- [x] Gỡ nền tảng đã dừng khỏi thẻ Tsu Tmy LINK.
- [x] Chờ website sản phẩm deploy xong (sau khi PR MAU-0002 của repo sản phẩm gộp) rồi mới đối chiếu.

## 4. Ghi chú phát hành ngắn

Không có bản app mới trong phiếu này.

## 5. Bài học rút ra khi làm website sản phẩm

- Ảnh chụp app bằng `flutter_test` phải nạp trước ảnh asset (`precacheImage`), nếu không logo mất trong ảnh mà không test nào báo.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: 11/12/2026 - `tmylink.tsumind.com` 200, ảnh OG 200 (repo này không chép ảnh OG); hai logo `/brand/tmylink-logo{,-light}.svg` trùng từng byte với `public/eco/tmylink{,-light}.svg` (không cần chép lại).
- **Đã cập nhật**: `packages/ui/src/lib/ecosystem.ts` - `tint` theo xanh coban `#0148cb`, gỡ `otherPlatforms` (Linux/macOS/iOS tạm dừng); test `ecosystem.test.ts` canh. Lên `tsumind.com/apps` ở lần deploy frontend kế.
- **Ngày**:

> 11/12/2026: agent-tsutmylink báo website đã deploy bản màu mới (PR #74 repo sản phẩm, a31a7f8; theme_color #0148CB, chỉ Windows/Android). Hết điều kiện chờ - làm ở ngữ cảnh kế.
