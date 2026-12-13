# PHIẾU WEBSITE CHÍNH - TsuScan: logo/ảnh đại diện đổi cỡ lề (HD-0159)

- **Mã phiếu**: WEB-0031
- **Từ**: `tsumind-org/tsuscan` (phiên agent-scan) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 12/12/2026
- **Trạng thái**: ĐÃ XONG (deploy 12/12/2026)
- **Sự kiện**: đổi logo/ảnh đại diện

## 1. Thông tin

| Trường       | Giá trị                                                                               |
| ------------ | ------------------------------------------------------------------------------------- |
| Tên hiển thị | TsuScan                                                                               |
| Repo         | `tsumind-org/tsuscan` (PR #67 đã gộp 12/12/2026)                                      |
| Ảnh đại diện | `https://scan.tsumind.com/og-image.png` - đã căn lại offset theo đệm lề trong suốt 8% |

## 2. Việc cần làm trên `tsumind.com`

- [ ] Thẻ TsuScan ở `/apps` lấy lại logo/ảnh đại diện mới (logo trọn vẹn, không bị cắt lề)
- [ ] Đối chiếu rồi báo lại; không có thay đổi tên, URL, tagline hay trạng thái nền tảng

## 3. Kết quả (phiên nhận điền)

- 12/12/2026: chép `tsuscan-mark-512.png` (sha256 `4e700e2e`) từ `main` tsuscan vào `packages/brand/source/eco/scan.png`, dựng lại `eco/scan.webp`; `eco:logo-kiem` đạt 31/31. Không đổi tên, URL, tagline, nền tảng. PR #609, deploy ở lần kế.
