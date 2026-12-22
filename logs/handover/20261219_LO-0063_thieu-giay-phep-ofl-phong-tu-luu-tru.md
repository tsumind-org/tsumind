# PHIẾU LO-0063 - thư mục phông tự lưu trữ thiếu tệp giấy phép OFL

- **Mã phiếu**: LO-0063
- **Trạng thái**: ĐÓNG (23/12/2026)
- **Từ**: phiên bộ quy ước (19/12/2026, xử lý phiếu XD-0081 do app-lich gửi) - **Đến**: phiên website chính `tsumind-org/tsumind`
- **Ưu tiên**: vừa - nghĩa vụ giấy phép khi phân phối lại phông

## 1. Hiện tượng

`apps/frontend-main/public/fonts/README.md` ghi "Bản sao giấy phép nằm cạnh file font" nhưng thư mục chỉ có tệp woff2 + README, không có tệp
giấy phép. SIL OFL 1.1 đòi kèm thông báo bản quyền + giấy phép khi phân phối lại (Be Vietnam Pro, JetBrains Mono, Exo 2, Chivo Mono nếu có).

## 2. Việc đề nghị

- [x] `scripts/sync-fonts.js` tải kèm `OFL-<Ho>.txt` (nguyên văn OFL 1.1 + dòng bản quyền thượng nguồn) cho mỗi họ phông, đặt cạnh woff2.
- [x] `npm run fonts:check` thêm một dòng kiểm: mỗi họ phông có woff2 thì `MUST` có tệp OFL tương ứng.
- [x] Bộ quy ước `13.114.0` chốt phông thân bài toàn hệ là **Be Vietnam Pro** (thay Inter) - website chính đã đúng, TM7b không còn việc chuyển
      sang Inter. Đối chiếu `packages/ui/src/tokens.css` với `.standards/tokens/tokens.css` sau khi đồng bộ.

## 3. Bài học rút ra

- README hứa một tệp mà cổng không kiểm thì lời hứa trôi; mỗi nghĩa vụ giấy phép nên có một dòng kiểm tự động.

## 4. Kết quả xử lý (phiên website chính điền)

- 22/12/2026, PR #736 (`cb5644f8`): thêm `OFL-BeVietnamPro.txt`, `OFL-ChivoMono.txt` nguyên văn từ `google/fonts`, ghim SHA-256 ở
  `scripts/sync-fonts.js`. Khác đề nghị: script không tải giấy phép từ mạng (CodeQL #208), chỉ đối chiếu băm; thêm họ phông mới thì chép tay.
- `fonts:check` và `fonts:sync` đỏ khi thiếu, bị sửa hoặc nhầm họ phông. `id.` và `console.` trước chỉ chép `.woff2`, nay chép cả giấy phép.
- Mục 3: sau khi đồng bộ 13.114.1 (#737), `--font-family` của `packages/ui/src/tokens.css` trùng danh sách phông của bộ quy ước.
- Production `deploy-2026.12.23.1`: `tsumind.com` và `id.` trả 200, trùng từng byte với repo. `console.` nằm sau Cloudflare Access (302) nên chưa đo
  được từ ngoài; bản dựng dùng cùng script chép, test `sharedAssets.test.ts` canh.
