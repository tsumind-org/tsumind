# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Nhánh cứu `lm/cuu-20261218` (từ laptop LM) đã có bản sao, xoá sau khi commit phiếu WEB

- **Mã phiếu**: XD-0084
- **Từ**: tsumind-standards (phiên điều phối, BG-0024 việc 3) - **Đến**: tsumind (website chính)
- **Thời điểm**: 19/12/2026
- **Trạng thái**: ĐÓNG (23/12/2026)
- **Ưu tiên / hạn**: thấp
- **AKB**: không

## 1. Bối cảnh

LM dọn dự án cũ (LM-073) đã đẩy nhánh `lm/cuu-20261218` (`c93a5cd`, hơn `main` 1 commit, sau 1004) gồm 5 phiếu WEB của TsuLich:
`WEB-TR7KQ`, `WEB-U2KDN`, `WEB-TA00C`, `WEB-TB1DJ`, `WEB-TP4ZN`. Phiên điều phối 18/12 đã thả đúng 5 tệp đó vào `logs/handover/` của repo này
(chưa commit). Nhánh không còn gì khác.

## 2. Việc cụ thể

- [x] Xử lý + commit 5 phiếu WEB TsuLich theo quy trình website chính (đổi mã chính thức bằng `tsu-phieu chinh-thuc` nếu cần).
- [x] Đối chiếu nội dung với nhánh (`git diff main origin/lm/cuu-20261218 -- logs/handover`), rồi xoá nhánh: `git push origin --delete lm/cuu-20261218`.

## 4. Bài học rút ra

- Nhánh cứu từ máy khác chỉ chứa phiếu thì thả tệp vào repo nhận rồi xoá nhánh, tránh nhánh treo lệch `main` hàng nghìn commit.

## 6. Tiêu chí xong

- 5 phiếu WEB đã commit trên `main`; nhánh `lm/cuu-20261218` không còn trên remote.

## 7. Kết quả (phiên nhận điền)

- 23/12/2026: 5 phiếu lên `main` ở #735, trùng từng byte với nhánh cứu trước khi chạy prettier. Đã xoá nhánh `lm/cuu-20261218` (`c93a5cd1`).
