# PHIẾU WEBSITE CHÍNH - TsuScan: cập nhật

- **Mã phiếu**: WEB-0036
- **Từ**: tsuscan (phiên agent-scan) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 14/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: đổi thông tin (màu bản sắc)

## 1. Thay đổi

Màu chủ đạo TsuScan đổi từ xanh thép sang **xanh dương tươi** `xanh-tuoi` (`tokens/products/scan.json`, bộ quy ước v13.90.0,
XD-0061): Sáng `#0166D0`, Tối `#67A8FF`. `https://scan.tsumind.com/` đã deploy màu mới (tsuscan PR #75), trả 200.
Tên, URL, mô tả, phiên bản (`26.12.1301-beta.2`), nền tảng: không đổi.

## 3. Việc cần làm trên `tsumind.com`

- [x] Đồng bộ bộ quy ước >= v13.90.0 và dựng lại, để thẻ/trang TsuScan trên `/apps` dùng màu mới; ảnh đại diện nếu chụp từ website thì chụp lại.

## 5. Bài học rút ra

- `chipTheme` đặt màu nhãn cố định làm mất chữ chip nằm trên nền tối cố định ở chế độ Sáng.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `scan.tsumind.com` (theo phiếu, đã deploy màu mới).
- **Đã cập nhật**: đồng bộ bộ quy ước v13.79.0 → v13.92.0, `npm run products:gen` sinh lại
  `productAccents.generated.ts` (scan Sáng `#0166D0` / Tối `#67A8FF`; kèm swico đổi theo bộ quy ước), `tint` của thẻ TsuScan
  đổi sang `#0166d0`. Ảnh đại diện là logo riêng (`/eco/scan.webp`), không chụp từ website ⇒ không chụp lại.
- **Ngày**: 14/12/2026
