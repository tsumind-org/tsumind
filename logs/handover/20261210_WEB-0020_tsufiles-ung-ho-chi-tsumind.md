# PHIẾU WEBSITE CHÍNH - TsuFiles: Ủng hộ chỉ còn trỏ tsumind.com (gỡ VietQR ở files.tsumind.com/ung-ho/)

- **Mã phiếu**: WEB-0020
- **Từ**: `tsumind-org/tsufiles` (Phase REL1 R2d, phiếu HD-0103) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 10/12/2026
- **Trạng thái**: XONG (10/12/2026)
- **Sự kiện**: đổi thông tin (bộ quy ước 13.73.0, ADR-0030, `PRODUCT_POLICY.md` 3.7.5)

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                                                                                                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị     | TsuFiles                                                                                                                                                                                                  |
| Repo             | `tsumind-org/tsufiles`                                                                                                                                                                                    |
| Website sản phẩm | `https://files.tsumind.com/ung-ho/` - nay chỉ giải thích + liên kết `https://tsumind.com/ung-ho?app=tsufiles`; ĐÃ GỠ mã VietQR, số tài khoản, danh sách nhà tài trợ (website sản phẩm không tự nhận tiền) |
| Ứng dụng         | Nút "Ủng hộ" (Cài đặt + Giới thiệu) ⇒ modal "Ủng hộ tính năng mới" ⇒ modal xác nhận ⇒ `https://tsumind.com/ung-ho?app=tsufiles` (vào bản phát hành kế)                                                    |
| GitHub Sponsor   | `.github/FUNDING.yml` ⇒ `https://tsumind.com/ung-ho?app=tsufiles`                                                                                                                                         |

## 2. Nền tảng và tải về

Không đổi.

## 3. Việc cần làm trên `tsumind.com`

- [ ] `tsumind.com/ung-ho?app=tsufiles` nhận `app=tsufiles` (slug = tên repo, như ví dụ của mẫu `UNG_HO_VA_MO_NGOAI_APP.md` mục 3; mã
      `tokens/products/files.json` là `files`). Nếu trang dùng `files` thì báo lại để TsuFiles đổi `ForkDefaults.SupportSlug` trước khi phát hành.
- [ ] Kênh ủng hộ VIB/VietQR từng hiện ở `files.tsumind.com/ung-ho/` đã gỡ khỏi website sản phẩm: nếu tsumind.com cần kênh đó thì lấy từ
      lịch sử git tsufiles (`website/src/data/ung-ho.json` trước PR R2d), không trỏ ngược về files.tsumind.com.
- [ ] Mục 3.9 điểm 8: `tsumind.com/ung-ho` không có chuyển hướng theo tham số (app của hệ đưa người dùng tới đây qua danh sách trắng).

## 4. Ghi chú phát hành ngắn

Chưa phát hành (đi cùng bản kế, Phase REL1).

## 5. Bài học rút ra khi làm website sản phẩm

- Giữ đường dẫn cũ `/ung-ho/` (bản 2.4.x đã cài còn trỏ về) nhưng chỉ còn chữ + liên kết - gỡ kênh tiền không làm gãy liên kết cũ.

## Kết quả (website chính, 10/12/2026)

- `https://tsumind.com/ung-ho?app=tsufiles` trả 200; tham số hợp lệ (`appParam` nhận `[a-z0-9._-]`), **giữ nguyên slug `tsufiles`**,
  không cần đổi `ForkDefaults.SupportSlug`. Tham số chỉ để ghi nguồn khi người dùng đăng nhập tạo mã ủng hộ kèm huy hiệu, không đổi giao diện.
- Kênh VIB/VietQR đã có sẵn trên `tsumind.com/ung-ho` (`apps/frontend-main/data/ung-ho.json`) - không cần lấy gì từ lịch sử tsufiles.
- Trang không chuyển hướng theo tham số (đã đọc `pages/ung-ho.tsx`).
