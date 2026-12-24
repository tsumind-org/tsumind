# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Chuẩn giao diện chung cho mọi app, màu được trùng (bộ quy ước 13.77.0)

- **Mã phiếu**: HD-0139
- **Loại**: HD (đổi hợp đồng dùng chung)
- **Từ**: `tsumind-org/tsumind-standards` (phiên điều phối) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 10/12/2026
- **Trạng thái**: ĐÓNG 24/12/2026 (đối chiếu BG-0029) - token đã đồng bộ; Tsu Tmy LINK đã đổi màu (WEB-0025); `--button-gradient` là SHOULD, không dùng vì giữ giao diện hiện tại
- **Ưu tiên / hạn**: thấp - lần sửa website kế
- **Phiếu liên quan**: HD-0136, [ADR-0033](https://github.com/tsumind-org/tsumind-standards/blob/main/docs/adr/0033-mau-duoc-trung-chuan-app-chung.md)

## 1. Bối cảnh

Chủ dự án chốt 10/12/2026: sản phẩm được dùng màu trùng nhau, chỉ bố cục website phải khác; mọi app máy tính, di động, tool dùng một chuẩn
tối giản có bóng mềm, kính nhẹ và nút gradient dịu. Giữa hai app chỉ khác màu chính, logo, nội dung.

## 2. Việc cụ thể

- [ ] Đồng bộ bộ quy ước lên `13.77.0` trở lên, sinh lại mọi tệp phụ thuộc token. Bộ sinh hoặc test kiểm danh sách vai trò cố định thì thêm
      `primary-from`, `primary-to`, `primary-shadow`, `highlight`.
- [ ] Nút chính của website `SHOULD` dùng `var(--button-gradient)`; bố cục và màu hiện tại giữ nguyên, không phải làm lại.
- [ ] Thẻ sản phẩm ở `/apps`: Tsu Tmy LINK đổi sang xanh coban + vàng khi nhận phiếu `WEB` của tsutmylink.

## 3. Bằng chứng

- Bản phát hành: https://github.com/tsumind-org/tsumind-standards/releases/tag/v13.77.0
- Token cũ không đổi giá trị ở sản phẩm nào ngoài `tmylink`.

## 4. Bài học rút ra

- Hiệu ứng kính và gradient phải đo tương phản ở điểm xấu nhất; `forced-colors` ép màu nhưng giữ alpha nên phải tự đặt nền đặc.

## 6. Tiêu chí xong

- Việc ở mục 2 xong hoặc ghi `na` kèm lý do; cổng token và ảnh vàng đạt.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**:
- **Ngày**:
- **Ghi chú cho phiên gửi**:
