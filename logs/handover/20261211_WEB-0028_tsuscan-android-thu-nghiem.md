# PHIẾU WEBSITE CHÍNH - TsuScan: phát hành phiên bản (bản thử nghiệm Android)

- **Mã phiếu**: WEB-0028
- **Từ**: `tsumind-org/tsuscan` (phiên agent-scan) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 11/12/2026
- **Trạng thái**: ĐÓNG (11/12/2026)
- **Sự kiện**: phát hành phiên bản + đổi trạng thái nền tảng

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------- |
| Tên hiển thị     | TsuScan                                                                                     |
| Repo             | `tsumind-org/tsuscan`                                                                       |
| Website sản phẩm | `https://scan.tsumind.com` - đã lên, có khối Tải về (PR #61 đã gộp, deploy xong 11/12/2026) |
| Ảnh đại diện     | `https://scan.tsumind.com/og-image.png` - đã có                                             |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị      | Phiên bản + ngày                            | Kênh tải                                                                                                |
| ----------------- | ------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Windows           | Sắp có                   | -                                           | chưa phát hành                                                                                          |
| Android           | Bản thử nghiệm           | 26.12.1101-beta.1, 11/12/2026 (Pre-release) | tệp APK ký từ GitHub Releases: `https://github.com/tsumind-org/tsuscan/releases/tag/v26.12.1101-beta.1` |
| Linux, macOS, iOS | không hiển thị (HD-0181) | -                                           | -                                                                                                       |

## 3. Việc cần làm trên `tsumind.com`

- [ ] `/apps`: thẻ TsuScan chuyển từ "Sắp có" sang "Bản thử nghiệm Android", nút tải trỏ `https://scan.tsumind.com/#tai-ve` (không trỏ thẳng APK)
- [ ] Nhật ký phiên bản: thêm 26.12.1101-beta.1 (11/12/2026)
- [ ] Bản kê phiên bản chung: nâng `latest` kênh `github` CHƯA làm (chờ token VR1 và `nang-ban-ke.py`, xem PLAN A3); beta là Pre-release nên không nâng

## 4. Ghi chú phát hành ngắn

Bản cài đầu tiên cho Android 8 trở lên: quét, nhận dạng chữ tiếng Việt trên máy, kho mã hoá, sao lưu `.tsubak`; cập nhật một chạm có kiểm chữ ký. Bản thử nghiệm, có thể còn lỗi.

## 5. Bài học rút ra khi làm website sản phẩm

- SHA-256, dung lượng, vân tay chứng thư nên đọc từ nguồn ghim (`data/android/apk-signing-cert.sha256`, digest của API Release) thay vì gõ tay; đã đối chiếu digest từng APK.
- Cảnh báo Dependabot mới sinh ra ở phụ thuộc bắc cầu lúc build (css-what qua astro → svgo) cần PR `overrides` riêng.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `scan.tsumind.com` đo 200, có khối `#tai-ve`.
- **Đã cập nhật**: `ecosystem.ts` thẻ TsuScan: Android "Bản thử nghiệm" (trạng thái `beta` mới), Windows "Sắp có", nút tải trỏ `scan.tsumind.com/#tai-ve`. Website chưa có nhật ký phiên bản theo app nên không có mục để thêm; `latest` của bản kê KHÔNG nâng (Pre-release).
- **Ngày**: 11/12/2026
