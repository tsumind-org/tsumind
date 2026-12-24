# PHIẾU WEBSITE CHÍNH - Tsu Guard: cập nhật

- **Mã phiếu**: WEB-0030
- **Từ**: tsumind-org/tsuguard (phiên `tsuguard-pb`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 11/12/2026
- **Trạng thái**: ĐÓNG 24/12/2026 (đối chiếu BG-0029) - thẻ Tsu Guard đã lên production (#789)
- **Sự kiện**: đổi thông tin (logo nền trong suốt mới + danh sách nền tảng)

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                                                              |
| ---------------- | ------------------------------------------------------------------------------------ |
| Tên hiển thị     | Tsu Guard                                                                            |
| Repo             | `tsumind-org/tsuguard` (Private, chưa phát hành)                                     |
| Website sản phẩm | `https://guard.tsumind.com` - trạng thái: đang dựng (chưa lên mạng, chờ XK3)         |
| Ảnh đại diện     | `https://guard.tsumind.com/og-image.png` - sinh lại từ nguồn mới (PB2/PB5)           |
| Biểu tượng       | logo giao diện nền trong suốt, không chữ: `assets/brand/` của repo tsuguard (PR #55) |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng | Trạng thái hiển thị | Phiên bản + ngày | Kênh tải                                                                            |
| -------- | ------------------- | ---------------- | ----------------------------------------------------------------------------------- |
| Windows  | Sắp có              | chưa phát hành   | `.exe`, `winget install tsumind.TsuGuard`, `scoop install tsuguard` (khi có bản ký) |

Không còn dòng Linux/macOS: đã gỡ khỏi website sản phẩm và README (HD-0184).

## 3. Việc cần làm trên `tsumind.com`

- [ ] Thẻ Tsu Guard ở `/apps`: dùng logo trong suốt mới (không ô nền, không chữ trong ảnh), nền tảng chỉ Windows, trạng thái "sắp có"

## 4. Ghi chú phát hành ngắn

Chưa phát hành.

## 5. Bài học rút ra khi làm website sản phẩm

- Cổng `check-nen-tang-dung.py` bắt dòng nền tảng đã dừng; thêm vào CI job website để không tái phạm.

## Kết quả (phiên website chính, 13/12/2026)

- CHƯA thêm thẻ: `guard.tsumind.com` chưa phân giải DNS (đo 13/12), repo Private, chưa phát hành - thẻ `/apps` mà nút Website
  gãy là tệ hơn không có thẻ. GIỮ MỞ: khi website lên (XK3 đóng) gửi lại phiếu này kèm đường dẫn logo trong suốt công khai; thẻ sẽ
  thêm với `platforms: []` + `otherPlatforms` Windows `status: 'soon'`.
