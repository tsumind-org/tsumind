# PHIẾU WEB-0053 - Logo Quly Thu Chi không nền

- **Mã phiếu**: WEB-0053
- **Từ**: phiên điều phối (`tsumind-standards`) - **Đến**: phiên website chính `tsumind`
- **Thời điểm**: 25/12/2026
- **Trạng thái**: ĐÃ XỬ LÝ (#831, `deploy-2026.12.25.13`, đã đo trang thật)
- **Ưu tiên**: thường - làm SAU khi `tsumind-org/qulythuchi#168` đã gộp và website sản phẩm đã triển khai

## 1. Bối cảnh

Quly Thu Chi đổi sang logo không ô nền, một bản cho nền Tối và một bản cho nền Sáng (`BRAND_ASSETS.md` mục 15.1).

## 2. Việc cần làm

- [x] `packages/brand/build-eco-icons.js`, mục `qulythuchi`: lấy hai tệp dưới đây, bỏ `mode: 'no-white'`.
  - Nền Tối: `https://qulythuchi.tsumind.com/brand/logo-qulythuchi.png`
  - Nền Sáng: `https://qulythuchi.tsumind.com/brand/logo-qulythuchi-light.png`
- [x] Chạy lại `build-eco-icons.js` **sau khi** website sản phẩm đã có bản mới. Giữ cấu hình cũ mà chạy lại thì logo nền Tối (trắng ngà) có thể bị xoá mất nét.
- [x] Xem thẻ Quly Thu Chi ở trang chủ và `/apps`, cả Sáng lẫn Tối.

## 3. Tiêu chí xong

Thẻ app hiện logo rõ trên hai nền, không còn ô trắng.

## 4. Kết quả (phiên nhận điền)

- **Đã làm**: hai tệp nguồn mới từ website sản phẩm (`as-is`, SHA-256 `a4f1500c61ce3ca2`, `c50cc321a0c3a9cc`), khai `logoLight`, thêm test, xem thẻ ở hai chế độ.
- **Ngày**: 25/12/2026
