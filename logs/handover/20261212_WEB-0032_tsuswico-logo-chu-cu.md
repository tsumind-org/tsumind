# PHIẾU WEBSITE CHÍNH - TsuSwico: đổi logo (chú cú, nền trong suốt)

- **Mã phiếu**: WEB-0032
- **Từ**: `tsumind-org/tsuswico` (phiên tsuswico-41) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 19:45 12/12/2026
- **Trạng thái**: ĐÃ XONG (deploy 12/12/2026)
- **Sự kiện**: đổi thông tin (logo/biểu tượng)

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị     | TsuSwico (không đổi)                                                                                            |
| Repo             | `tsumind-org/tsuswico`                                                                                          |
| Website sản phẩm | `https://swico.tsumind.com` - đã lên (logo mới lên sau khi PR logo gộp + deploy)                                |
| Ảnh đại diện     | `https://swico.tsumind.com/og-image.png` (1200×630) - đã sinh lại với logo mới                                  |
| Biểu tượng       | Logo MỚI: chú cú xanh, nền trong suốt, không chữ (BRAND_ASSETS 15.1) - thay logo cũ (nét trắng trên ô xám than) |

## 2. Việc cần làm ở website chính

- [ ] Thay `apps/frontend-main/public/eco/swico.svg`, `swico-light.svg`, `swico-adaptive.svg` (bản vector của logo CŨ) bằng logo
      mới. Nguồn (một bản cho cả nền Sáng/Tối, không có `-light`): - `assets/brand/source/logo-tsuswico.png` (1024×1024 RGBA, master) trong repo `tsumind-org/tsuswico`, hoặc - bản phục vụ đã sinh: `https://swico.tsumind.com/brand/logo-swico-{256,512}.{avif,webp,png}`.
- [ ] Bỏ mục `swico` khỏi `packages/brand/build-vector-marks.js` (ảnh gốc `logo-swico.png` đã gỡ khỏi repo sản phẩm - URL raw
      cũ sẽ 404); logo mới là raster có chuyển sắc, vector hoá tự động làm mất chi tiết (đã thử vtracer).
- [ ] Thẻ app `/apps` + menu hệ sinh thái: đặt logo không bo góc/không cắt (BRAND_ASSETS 15.2 điểm 2).

## 3. Bằng chứng

- Ảnh chụp nghiệm thu: `docs/brand/anh-chup/` trong repo tsuswico (đầu trang 390/1280 Sáng/Tối, bảng icon 16-256, maskable,
  apple-touch, og-image). Cổng `check-logo-nen.py` (bản bộ quy ước 13.88) 0 vi phạm.

## 4. Bài học rút ra

- Logo AI giao dạng ô icon trên nền sáng: dấu hiệu (chú cú) tách thành một thành phần liên thông riêng khỏi khung ô ⇒ tách bằng
  máy + Real-ESRGAN x4 cho master 1024 sạch, không cần vẽ lại.

## 5. Kết quả (phiên website chính điền)

- **Đã làm**:
- **Ngày**:

- 12/12/2026 (phiên tsumind): đã nhận. Đo `swico.tsumind.com/brand/logo-swico-512.png` = 404 ⇒ nguồn chưa lên (PR tsuswico#120 chưa gộp/deploy). Chưa sửa `eco/swico*.svg` và `build-vector-marks.js`; làm khi URL trả 200.

- 12/12/2026: nguồn lên mạng (200). `swico` chuyển sang `build-eco-icons.js` (URL logo-swico-512.png, as-is), gỡ khỏi `build-vector-marks.js`, xoá 3 SVG, `ecosystem.ts` logo `/eco/swico.webp` (bỏ logoLight), sửa test; `eco:logo-kiem` 29/29, test ui 379 đạt.
