# PHIẾU WEB-0003 - Tsu Scan có logo riêng (cú + tia quét): cập nhật thẻ trên tsumind.com/apps

- **Mã phiếu**: WEB-0003
- **Từ**: `tsumind-org/tsuscan` (phiên `tsuscan-d3`, agent-scan) - **Đến**: repo website chính `tsumind-org/tsumind` (`~/projects/tsudev`)
- **Thời điểm**: 04/12/2026
- **Trạng thái**: ĐÓNG (08/12/2026, cùng PR của WEB-0011)
- **Ưu tiên / hạn**: thấp - khi phiên website chính rảnh; sản phẩm chưa phát hành (GĐ1, chưa có website riêng P11)
- **Loại thay đổi**: logo/ảnh sản phẩm (BRAND_ASSETS.md mục 15.6)

## 1. Bối cảnh

Chủ dự án giao logo riêng cho Tsu Scan ngày 04/12/2026 (thay logo tsudev chung). Bộ tài sản đã sinh trong repo tsuscan,
nhánh `feat/p7c-ocr` (PR P7c, sẽ gộp vào `main`): `assets/brand/` + dây chuyền `tools/brand/`.

## 2. Việc / đề xuất cụ thể

- [ ] Thẻ Tsu Scan trên `tsumind.com/apps` dùng logo mới. Nguồn đề xuất (sau khi PR gộp `main`):
      `assets/brand/dist/logo/tsuscan-mark-{128,256,512}.{avif,webp,png}` (nền trong suốt, nền Tối) và
      `tsuscan-mark-light-*` (nền Sáng); icon ô vuông `assets/brand/dist/app-icon/tsuscan-app-icon-squircle-{256,512}.png`.
- [ ] Ảnh chia sẻ: `assets/brand/dist/social/og-image-1200x630.png`. Khi website `tsuscan.tsumind.com` dựng (P11), phiếu WEB
      kế sẽ báo URL công khai để `build-eco-icons.js` lấy thẳng từ đó.
- [ ] Không đổi tên, tagline, trạng thái nền tảng (vẫn "đang phát triển", GĐ1 Android + Windows).

## 3. Bằng chứng

SHA-256 ảnh gốc `assets/brand/source/original/logo-tsuscan.png`: `74f05f9b7eb1f10f33df623c37b0d37efa4404e11b6bfcad7031b22f73bb8f27`;
mọi tệp sinh có băm trong `assets/brand/MANIFEST.json` (CI `python3 -I tools/brand/build_brand.py --check`).

## 4. Bài học rút ra

Ảnh logo raster có quầng sáng trên nền tối: vector hoá tự động (vtracer) ra SVG nặng hơn PNG và mất quầng - dùng `<picture>`
AVIF → WebP → PNG đa cỡ thay SVG (chi tiết phiếu KN-0006 ở bộ quy ước).

## 5. Kết quả (phiên website chính điền)

## 5. Kết quả (phiên website chính điền)

- 08/12/2026: thẻ TsuScan lên `/apps` (WEB-0011) dùng logo riêng - nguồn `tsuscan-app-icon-squircle-512.png` ở `main` tsuscan
  (sha256 `53bf5430…`), `packages/brand/source/eco/scan.png` → `apps/frontend-main/public/eco/scan.webp` 128px qua `build-eco-icons.js`.
  Website lên ⇒ đổi nguồn sang URL của website và xoá tệp gốc. Tên, tagline, trạng thái nền tảng không đổi.
