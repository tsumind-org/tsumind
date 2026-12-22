# PHIẾU LO-0063 - thư mục phông tự lưu trữ thiếu tệp giấy phép OFL

- **Mã phiếu**: LO-0063
- **Trạng thái**: MỞ
- **Từ**: phiên bộ quy ước (19/12/2026, xử lý phiếu XD-0081 do app-lich gửi) - **Đến**: phiên website chính `tsumind-org/tsumind`
- **Ưu tiên**: vừa - nghĩa vụ giấy phép khi phân phối lại phông

## 1. Hiện tượng

`apps/frontend-main/public/fonts/README.md` ghi "Bản sao giấy phép nằm cạnh file font" nhưng thư mục chỉ có tệp woff2 + README, không có tệp
giấy phép. SIL OFL 1.1 đòi kèm thông báo bản quyền + giấy phép khi phân phối lại (Be Vietnam Pro, JetBrains Mono, Exo 2, Chivo Mono nếu có).

## 2. Việc đề nghị

- [ ] `scripts/sync-fonts.js` tải kèm `OFL-<Ho>.txt` (nguyên văn OFL 1.1 + dòng bản quyền thượng nguồn) cho mỗi họ phông, đặt cạnh woff2.
- [ ] `npm run fonts:check` thêm một dòng kiểm: mỗi họ phông có woff2 thì `MUST` có tệp OFL tương ứng.
- [ ] Bộ quy ước `13.114.0` chốt phông thân bài toàn hệ là **Be Vietnam Pro** (thay Inter) - website chính đã đúng, TM7b không còn việc chuyển
      sang Inter. Đối chiếu `packages/ui/src/tokens.css` với `.standards/tokens/tokens.css` sau khi đồng bộ.

## 3. Bài học rút ra

- README hứa một tệp mà cổng không kiểm thì lời hứa trôi; mỗi nghĩa vụ giấy phép nên có một dòng kiểm tự động.

## 4. Kết quả xử lý (phiên website chính điền)

-
