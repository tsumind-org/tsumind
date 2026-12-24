# PHIẾU - NB1R: dữ liệu tuyệt đối ở thiết bị - kiểm kê đường mạng, gỡ tài khoản/báo lỗi mạng, khai `network-egress.json`

- **Mã phiếu**: 20261202-NB1R - **Từ**: phiên điều phối `tsudev-standards` - **Đến**: phiên của repo `tsudev`
- **Trạng thái**: ĐANG LÀM (chờ `XD-0094`) - **Mức**: CAO - **Chuẩn**: bộ quy ước `v12.0.0`, `docs/adr/0008-du-lieu-tuyet-doi-o-thiet-bi.md`,
  `PRODUCT_POLICY.md` v5.0.0 mục 7, `APP_INTEGRITY.md` v2.0.0, `SECURITY_BASELINE.md` 12.8
- **Hạn**: trước bản phát hành kế tiếp của repo (cổng `check-standards.sh` 5f đang LƯU Ý, sẽ TRƯỢT khi có `network-egress.json`)

## 1. Quyết định chủ dự án (02/12/2026, D-NB1)

"Tuyệt đối - chỉ kiểm phiên bản": KHÔNG có đường đưa dữ liệu/tài nguyên người dùng lên internet. Mạng chỉ dùng: E1 GET bản kê phiên bản
có chữ ký, E2 tải gói đã ký, E3 cơ chế cửa hàng, E4 mạng nội bộ (`LOCAL_SYNC.md`), E5 ngoại lệ chức năng chính có ADR repo + chủ dự án
duyệt. Bỏ tài khoản/đăng nhập, telemetry, báo lỗi qua mạng (thay bằng "Xuất báo lỗi ra tệp"), chứng thực gửi máy chủ, SDK bên thứ ba có
mạng, phông/CDN tải lúc chạy, cấu hình từ xa. Pro: cửa hàng hoặc mã kích hoạt ngoại tuyến `.tsulic`.

## 2. Đo trên máy (02/12/2026, cổng egress với tệp khai tạm chỉ có `tsumind.com`/`github.com`)

94 vị trí - `tsudev.com` ×10, `pkg.tsudev.com` ×6, `challenges.cloudflare.com` ×5, `www.youtube-nocookie.com` ×3, `player.vimeo.com` ×3, `files.tsudev.com` ×3, `lotus.tsudev.com` ×3, `compass.tsudev.com` ×3

Số đo là điểm khởi đầu: có thể gồm liên kết tài liệu, không gian tên định dạng tệp (khai `neutral_hosts`), công cụ dựng (khai
`scan_exclude` + lý do). Mỗi vị trí còn lại là một đường mạng phải gỡ hoặc khai đúng E1-E5.

## 3. Việc phải làm

- [x] Kiểm kê (ghi bảng vào mục Kết quả): mọi đường mạng (URL, client HTTP/WebSocket, SDK), tài khoản/đăng nhập, báo lỗi/telemetry,
      chứng thực app, phông/CDN, vị trí dữ liệu, `allowBackup`, quyền mạng Android.
- [x] Lập Phase gỡ trong `docs/PLAN.md` (bản phát hành kế tiếp); sản phẩm đã có tài khoản trên máy chủ ⇒ thông báo trước + cho xuất + xoá
      theo Luật 91/2025/QH15, ghi nhật ký xoá (ADR-0008 mục 3); người đã mua Pro theo tài khoản ⇒ báo chủ dự án cấp `.tsulic`.
- [ ] Chép `.standards/templates/network-egress.json` ra gốc repo, khai đúng; `.standards/scripts/check-network-egress.sh` đạt.
- [ ] Test chế độ máy bay (đủ tính năng trừ kiểm cập nhật) + đo proxy trước phát hành: 0 yêu cầu ngoài E1-E5.
- [ ] Cần internet cho chức năng chính ⇒ ADR repo theo khuôn E5 (ADR-0008 mục 2.3) + chủ dự án duyệt, khai `exceptions`.
- [ ] `/privacy`: "không thu thập, không gửi dữ liệu người dùng; mạng chỉ để kiểm phiên bản/tải cập nhật".
- [ ] Điền mục Kết quả, nhắn phiên điều phối.

## Kết quả (phiên repo điền)

24/12/2026, repo `tsumind`:

- **Kiểm kê**: bảng đầy đủ ở `docs/adr/0010-duong-mang-cua-website-chinh.md`. Đo lại còn 56 vị trí (trước 94). Không có SDK theo dõi, telemetry, phông CDN;
  năm trang production không nạp Cloudflare Web Analytics.
- **Đã siết**: CSP `tsumind.com` bỏ `static.cloudflareinsights.com`, `connect-src` từ `https:` trần còn `'self'` + Turnstile, có test canh. Production: `deploy-2026.12.24.12`, Turnstile vẫn chạy, không lỗi CSP.
- **`network-egress.json`: CHƯA tạo.** Cổng chưa có loại khai đúng cho website có máy chủ; khai mượn loại khác là khai sai. Đã gửi `XD-0094` cho
  `tsumind-standards`.
- **ADR**: ADR-0010 của repo, chủ dự án duyệt 24/12/2026.
- **Không áp dụng**: `allowBackup`, quyền mạng Android, test chế độ máy bay (website, không có bản cài). Tài khoản là chức năng của `id.` và tuỳ chọn.
- **`/privacy`**: câu "không thu thập" không đúng với website có tài khoản nên không chép vào. Trang đã nêu nhóm bên xử lý dữ liệu nhưng chưa nêu tên từng bên;
  có nên nêu tên hay không là câu chữ pháp lý, chờ chủ dự án chọn.
