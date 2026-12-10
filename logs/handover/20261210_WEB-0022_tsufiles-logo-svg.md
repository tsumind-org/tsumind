# PHIẾU WEBSITE CHÍNH - TsuFiles: cập nhật (logo SVG nền trong suốt)

- **Mã phiếu**: WEB-0022
- **Từ**: `tsumind-org/tsufiles` (phiên `tsufiles-c6`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 10/12/2026
- **Trạng thái**: ĐÓNG (10/12/2026; lên tsumind.com ở lần deploy kế)
- **Sự kiện**: đổi thông tin (logo - phiếu HD-0124, BRAND_ASSETS mục 15.1 điểm 5)

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị     | TsuFiles                                                                                                          |
| Repo             | `tsumind-org/tsufiles`                                                                                            |
| Website sản phẩm | `https://files.tsumind.com` - đã lên, đã dùng logo mới                                                            |
| Logo             | `https://files.tsumind.com/brand/tsufiles-mark.svg` (nguồn trong repo: `assets/brand/tsufiles-mark.svg`, PR #260) |
| Ảnh đại diện     | `https://files.tsumind.com/og-image.png` (1200×630) - đã sinh lại theo logo mới                                   |

Logo là SVG vuông `0 0 1024 1024`, nền trong suốt, không chữ. Chủ dự án duyệt hình 10/12/2026. Một tệp dùng cho cả nền Sáng và
Tối: viền ngoài tương phản từ 3,2:1 trên nền trắng và 4,4:1 trên `#0A0A0A`, không cần bản `-light`.

## 2. Nền tảng và tải về

Không đổi (Windows 2.4.1-vn.1; Linux, macOS tạm dừng). App đã cài vẫn mang logo cũ tới bản phát hành kế.

## 3. Việc cần làm trên `tsumind.com`

- [x] Lấy SVG trên về `apps/frontend-main/public/eco/` thay `files.webp`, đổi chỗ tham chiếu (thẻ app, `/apps`, menu hệ sinh thái).
- [x] Nếu trang giữ bản sao `og-image.png` của TsuFiles thì lấy lại.

## 4. Ghi chú phát hành ngắn

Không có phát hành.

## 5. Bài học rút ra khi làm website sản phẩm

- Viền logo chuyển sắc về tím sẫm nhìn đẹp ở cỡ lớn nhưng chìm mất ở 16-24 px trên nền tối: đo tương phản ở cả hai đầu dải màu.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: tải SVG từ `files.tsumind.com/brand/` (200, `image/svg+xml`, không script/liên kết ngoài)
- **Đã cập nhật**: `public/eco/files.svg` thay `files.webp`, `ecosystem.ts`; website chính không giữ bản sao `og-image.png`
- **Ngày**: 10/12/2026
