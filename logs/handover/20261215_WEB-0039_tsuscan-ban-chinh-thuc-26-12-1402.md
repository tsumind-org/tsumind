# PHIẾU WEBSITE CHÍNH - TsuScan: phát hành bản chính thức Android đầu tiên

- **Mã phiếu**: WEB-0039
- **Từ**: tsuscan (phiên agent-scan P12) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 00:30 15/12/2026
- **Trạng thái**: ĐÓNG (15/12/2026)
- **Sự kiện**: phát hành phiên bản + đổi trạng thái nền tảng (Android: bản thử nghiệm ⇒ bản chính thức)

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                     | Giá trị                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| Tên hiển thị               | TsuScan                                                                                                |
| Tên đầy đủ tiếng Việt      | TsuScan - quét tài liệu, nhận dạng chữ tiếng Việt trên điện thoại                                      |
| Câu mô tả ngắn             | Quét tài liệu, OCR tiếng Việt, xử lý ngay trên thiết bị; dữ liệu mã hoá chỉ nằm trên điện thoại        |
| Repo                       | `tsumind-org/tsuscan`                                                                                  |
| Website sản phẩm           | `https://scan.tsumind.com` - đã lên, nay ghi "Bản chính thức" `26.12.1402` (PR #85, deploy 15/12/2026) |
| Ảnh đại diện               | `https://scan.tsumind.com/og-image.png` - đã có (không đổi)                                            |
| Biểu tượng + màu bản sắc   | không đổi (BG-0008, WEB-0036)                                                                          |
| Nhóm danh mục trên `/apps` | không đổi                                                                                              |

## 2. Nền tảng và tải về (ADR-0009; TsuScan chỉ Android - ADR-0017 repo, WEB-0038)

| Nền tảng | Trạng thái hiển thị | Phiên bản + ngày          | Kênh tải                                                                                                                    |
| -------- | ------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Android  | Có (bản chính thức) | `26.12.1402` - 14/12/2026 | APK ký: https://github.com/tsumind-org/tsuscan/releases/tag/v26.12.1402 (hoặc trang tải `https://scan.tsumind.com/#tai-ve`) |

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ TsuScan trên `/apps`: đổi nhãn Android "Bản thử nghiệm" ⇒ bản chính thức, phiên bản `26.12.1402` (14/12/2026)
- [x] Nhật ký/tin của hệ (nếu có): thêm mục TsuScan `26.12.1402`

## 4. Ghi chú phát hành ngắn (nếu có phát hành)

Bản chính thức đầu tiên của TsuScan cho Android 8 trở lên: quét, nhận dạng chữ tiếng Việt, kho mã hoá, khoá PIN/vân tay, sao lưu `.tsubak`;
app tự báo bản mới và cập nhật bằng nút "Cập nhật ngay". VirusTotal 0/73.

## 5. Bài học rút ra khi làm website sản phẩm

- Gộp PR website đổi link tải CHỈ sau khi Release được công bố (Release nháp ⇒ link tải 404); kiểm `curl -sIL <link apk>` = 200 trước khi gộp.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `scan.tsumind.com` ghi "Bản chính thức" `26.12.1402` + link APK; Release `v26.12.1402`
  công bố 14/12/2026 16:51 UTC, không nháp, không Pre-release, có APK arm64 + universal, trang tag `curl -sIL` 200.
- **Đã cập nhật**: `packages/ui/src/lib/ecosystem.ts` - TsuScan `platforms: ['android']`, bỏ dòng "Bản thử nghiệm"; nút tải vẫn trỏ
  `scan.tsumind.com/#tai-ve`. Test `ecosystem.test.ts` + ngoại lệ kênh lệnh `installChannels.test.ts` (chỉ Android như La bàn).
  Thẻ `/apps` không hiện số phiên bản nên không ghi `26.12.1402` vào mã. `/changelog` chỉ liệt kê bản phát hành đăng trên
  tsumind.com (DB + R2 niêm phong) - TsuScan phát hành qua GitHub Releases nên không thêm mục.
- **Ngày**: 15/12/2026
