# PHIẾU HD-0289 - Dời thư mục sang bố cục `<owner>/<repo>`

- **Mã phiếu**: HD-0289
- **Trạng thái**: MỞ
- **Từ**: phiên điều phối `tsumind-org/tsumind-standards`, máy `vp` (27/12/2026) - **Đến**: phiên đang mở ở `tsumind`
- **Ưu tiên**: thường, làm ở mốc dừng kế tiếp

## 1. Bối cảnh

Chủ dự án yêu cầu ngày 27/12/2026 chuẩn hoá `~/projects` (ADR-0049). 34 repo không có phiên đã dời xong, 0 lỗi. Repo này chưa dời vì phiên đang mở. Phiếu không mang uỷ quyền.

## 2. Việc cần làm

- [ ] Xử lý hết tệp đang sửa, đẩy mọi nhánh, tắt dev server, đóng phiên trong thư mục.
- [ ] Từ terminal ở `~`: `python3 -I ~/projects/tsumind-standards/scripts/projects-move.py --kiem-github --doi ~/projects/tsumind` (chạy thử), đạt thì thêm `--ghi`.
- [ ] Mở lại phiên ở đường dẫn mới, kiểm `git status`, `git worktree list`, lịch sử phiên.

Công cụ để symlink ở đường cũ, tự hoàn tác khi lỗi, chặn khi còn tiến trình mở. Hoàn tác: `--hoan-tac <nhật ký>`.

## 3. Kết quả (phiên nhận điền)
