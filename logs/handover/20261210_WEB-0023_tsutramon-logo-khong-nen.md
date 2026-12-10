# PHIẾU WEBSITE CHÍNH - TsuTramon: cập nhật logo

- **Mã phiếu**: WEB-0023
- **Từ**: `tsumind-org/tsutramon` (phiên `tsutramon-fe`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 18:00 10/12/2026
- **Trạng thái**: ĐÓNG (10/12/2026)
- **Sự kiện**: đổi thông tin (logo)

## 1. Thông tin

Logo TsuTramon mới cho thẻ app (HD-0119, BRAND_ASSETS 15.1): chú cú viền trắng, **nền trong suốt**, 1024x1024.

| Trường                        | Giá trị                                                                                        |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| Nguồn (repo công khai)        | `tsumind-org/tsutramon` nhánh `main`: `assets/brand/logo-tsutramon.png` (kèm `.webp`, `.avif`) |
| Website sản phẩm (sau deploy) | `https://tramon.tsumind.com/brand/logo-tsutramon.png` (512x512), `og-image.png` mới            |

## 3. Việc cần làm trên `tsumind.com`

- [ ] Thay logo thẻ TsuTramon ở trang chủ và `/apps` (`apps/frontend-main/public/eco/`), sinh từ tệp nguồn trên.
- [ ] Không đặt `border-radius`/mặt nạ tròn lên logo: sẽ cắt mất tai cú.

## 5. Bài học rút ra khi làm website sản phẩm

- CSS `border-radius: 22%` đặt cho logo ô vuông cũ sẽ cắt logo trong suốt - soát khi thay logo.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `https://tramon.tsumind.com/brand/logo-tsutramon.png` 200 `image/png`.
- **Đã cập nhật**: `eco/trafficmonitor.webp` sinh từ URL đó, bỏ bản `-light`; bỏ bo góc logo ở trang chủ và menu hệ sinh thái.
- **Ngày**: 10/12/2026
