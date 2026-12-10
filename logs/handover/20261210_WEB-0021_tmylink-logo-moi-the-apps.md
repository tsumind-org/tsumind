# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: cập nhật logo

- **Mã phiếu**: WEB-0021
- **Từ**: `TsuTmyLINK/tsutmylink` (agent-tsutmylink) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 10/12/2026
- **Trạng thái**: ĐÓNG (10/12/2026; lên tsumind.com ở lần deploy kế)
- **Sự kiện**: đổi thông tin (logo mới - phiếu HD-0127)

## 1. Thông tin

| Trường                  | Giá trị                                                                          |
| ----------------------- | -------------------------------------------------------------------------------- |
| Tên hiển thị            | Tsu Tmy LINK                                                                     |
| Repo                    | `TsuTmyLINK/tsutmylink`                                                          |
| Website sản phẩm        | `https://tmylink.tsumind.com` - đã lên                                           |
| Logo nền Tối            | `https://tmylink.tsumind.com/brand/tmylink-logo.svg`                             |
| Logo nền Sáng           | `https://tmylink.tsumind.com/brand/tmylink-logo-light.svg`                       |
| Logo một tệp (adaptive) | `https://tmylink.tsumind.com/brand/tmylink-logo-adaptive.svg` (dùng qua `<img>`) |
| Ảnh đại diện            | `https://tmylink.tsumind.com/og-image.png` (đã đổi)                              |

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ app ở trang chủ + `/apps`: thay logo cũ (dải lụa) bằng 3 SVG trên, lưu vào `apps/frontend-main/public/eco/`.
- [ ] Màu thẻ CHƯA đổi: sẽ đổi sang xanh dương + vàng khi bộ quy ước phát hành lớp `tmylink` mới (HD-0136).

## 5. Bài học rút ra

- SVG adaptive có `<style>` nội tuyến: mở thẳng URL dưới CSP `style-src 'self'` thì màu không áp; dùng qua `<img>` thì bình thường.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: tải 3 SVG từ `tmylink.tsumind.com/brand/` (200, `image/svg+xml`, không script/liên kết ngoài)
- **Đã cập nhật**: `public/eco/tmylink.svg` + `tmylink-light.svg` (bản adaptive không cần), `ecosystem.ts`, bỏ `tmylink.webp`; màu thẻ chờ HD-0136
- **Ngày**: 10/12/2026
