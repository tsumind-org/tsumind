# PHIẾU WEBSITE CHÍNH - TsuScan: đổi trạng thái nền tảng (chỉ Android)

- **Mã phiếu**: WEB-0038
- **Từ**: `tsumind-org/tsuscan` (phiên agent-scan) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 14/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: đổi trạng thái nền tảng

## 1. Thông tin sản phẩm

Không đổi tên, URL, mô tả, màu (màu xanh-tuoi: WEB-0036). Phiên bản hiện tại `26.12.1301-beta.2` (bản thử nghiệm Android).

## 2. Nền tảng và tải về

| Nền tảng | Trạng thái hiển thị | Phiên bản + ngày               | Kênh tải                                                     |
| -------- | ------------------- | ------------------------------ | ------------------------------------------------------------ |
| Android  | Bản thử nghiệm      | 26.12.1301-beta.2 (13/12/2026) | APK ký trên GitHub Releases (qua `scan.tsumind.com/#tai-ve`) |

Windows: **gỡ hẳn** (chủ dự án 14/12/2026, tsuscan ADR-0017) - không ghi "Sắp có", không ghi "tạm dừng" (`PRODUCT_POLICY.md` 5.1 điểm 4a).

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ TsuScan ở `/apps` (và nơi khác nếu có): bỏ Windows "Sắp có", chỉ còn Android.

## 4. Ghi chú phát hành ngắn

- Không có phát hành mới.

## 5. Bài học rút ra khi làm website sản phẩm

- Bỏ một khối trang chủ thì sửa cả chú thích đánh số khối trong mã + `ARCHITECTURE.md` mục 8, và kiểm lại độ dài `description` các trang có nhắc
  nền tảng (trang 404 tụt dưới 120 ký tự khi bỏ chữ "Windows").

## 6. Kết quả (phiên website chính điền)

- **Đã cập nhật**: `packages/ui/src/lib/ecosystem.ts` thẻ TsuScan chỉ còn Android "Bản thử nghiệm" (gỡ dòng Windows "Sắp có");
  test `ecosystem.test.ts` canh. Không nơi nào khác trong `apps/frontend-main` nhắc TsuScan + Windows.
- **Ngày**: 14/12/2026
