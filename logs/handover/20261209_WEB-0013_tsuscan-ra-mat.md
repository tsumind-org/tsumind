# PHIẾU WEBSITE CHÍNH - TsuScan: ra mắt

- **Mã phiếu**: WEB-0013
- **Từ**: `tsumind-org/tsuscan` (phiên agent-scan P11) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 09/12/2026
- **Trạng thái**: ĐÓNG (09/12/2026)
- **Sự kiện**: ra mắt (website sản phẩm đã lên `https://scan.tsumind.com`; tiếp nối WEB-0011 "dựng mới")

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                     | Giá trị                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| Tên hiển thị               | TsuScan                                                                                        |
| Tên đầy đủ tiếng Việt      | TsuScan - quét giấy tờ, nhận dạng chữ tiếng Việt trên máy                                      |
| Câu mô tả ngắn (vi)        | Quét giấy tờ, nhận dạng chữ tiếng Việt ngay trên máy, dữ liệu được mã hóa. (không đổi)         |
| Repo                       | `tsumind-org/tsuscan`                                                                          |
| Website sản phẩm           | `https://scan.tsumind.com` - trạng thái: **đã lên** (dự án Pages `tsuscan`, tên miền `active`) |
| Ảnh đại diện               | `https://scan.tsumind.com/og-image.png` (1200×630) - đã có, trả 200                            |
| Biểu tượng + màu bản sắc   | `tokens/products/scan` (bộ quy ước v13.59.0, HD-0060) - đã sync vào tsuscan (PR #40)           |
| Nhóm danh mục trên `/apps` | Tệp & dữ liệu (như WEB-0011)                                                                   |

Kiểm chứng 09/12/2026 (máy agent + bước "Kiểm trang trả 200" của CI, run 48149159520):

- `https://scan.tsumind.com/` ⇒ 200, `<title>TsuScan | TsuMIND</title>`; `/privacy/`, `/og-image.png` ⇒ 200.
- Header: `content-security-policy` (`default-src 'none'`...), `strict-transport-security` (preload), `x-frame-options: DENY`,
  `x-content-type-options: nosniff`, `referrer-policy`, `permissions-policy` - giống bản `tsuscan.pages.dev`.
- API Pages: `scan.tsumind.com status=active`, xác minh `active`.

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị | Phiên bản + ngày | Kênh tải                          |
| ----------------- | ------------------- | ---------------- | --------------------------------- |
| Windows           | Sắp có              | -                | (P12)                             |
| Android           | Sắp có              | -                | (P12; Google Play sau 25/12/2026) |
| Linux, macOS, iOS | Tạm dừng phát triển | -                | -                                 |

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ `scan` trong `packages/ui/src/lib/ecosystem.ts`: khai `website: "https://scan.tsumind.com"` (bật nút Website) - trang đã trả 200.
- [x] Giữ nguyên trạng thái nền tảng (Windows + Android "Sắp có", Linux/macOS/iOS "Tạm dừng"), `platforms` rỗng, ngoại lệ C4 (chưa có gói).
- [x] Nhật ký/tin mới (nếu website chính có mục này): "Ra mắt website TsuScan - scan.tsumind.com".
- [x] Đóng WEB-0011 (phần chờ "ra mắt" đã xong).

## 4. Ghi chú phát hành ngắn

Không (chưa phát hành app; chỉ ra mắt website giới thiệu).

## 5. Bài học rút ra khi làm website sản phẩm

- Gắn tên miền tuỳ chỉnh Pages bằng chính token deploy tầng 0 (`Pages · Edit`, API `POST .../pages/projects/<p>/domains`, chạy lại an toàn):
  KHÔNG cần nới quyền DNS cho token CI; chỉ bản ghi CNAME phải do người có `DNS · Edit` tạo (POST domains không tự tạo CNAME).
- Ngay sau khi tạo CNAME proxied, tên miền có thể trả `522` vài phút tới khi Pages xác minh xong (`pending` ⇒ `active`); chạy lại job
  deploy để xác nhận `status=active` thay vì sửa DNS.
- CI tự kiểm hạn khoá deploy (`/accounts/<id>/tokens/verify` - chỉ trạng thái + ngày hết hạn) trước khi deploy, cảnh báo khi còn ≤ 14 ngày.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `https://scan.tsumind.com` đo 200 lúc 09/12/2026 (phiên website chính).
- **Đã cập nhật**: thẻ `scan` trong `packages/ui/src/lib/ecosystem.ts` khai `website` (nút Website trên `/apps`); `platforms` rỗng,
  Windows + Android "Sắp có", Linux/macOS/iOS "Tạm dừng" giữ nguyên; test `ecosystem.test.ts` canh. Mục "nhật ký/tin mới": website chính
  không có mục tin riêng ngoài blog - không viết bài cho riêng lần ra mắt website (đăng bài khi app phát hành bản đầu). WEB-0011 ĐÓNG.
- **Ngày**: 09/12/2026 (lên `tsumind.com` ở lần deploy cùng phiên)
