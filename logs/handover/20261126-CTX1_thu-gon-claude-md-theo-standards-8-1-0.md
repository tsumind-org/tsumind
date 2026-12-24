# PHIẾU BÀN GIAO - Thu gọn CLAUDE.md/AGENTS.md theo standards v8.1.0 mục 4.3

- **Mã phiếu**: 20261126-CTX1
- **Từ**: phiên cấu hình máy (projects-dc) - **Đến**: phiên đang làm ở repo `tsudev`
- **Thời điểm**: 17:44 26/11/2026
- **Trạng thái**: ĐÓNG (24/12/2026)
- **Nhánh git**: tự chọn nhánh riêng (vd. `chore/ctx1-thu-gon-claude-md`)

## 0. Bối cảnh

Chủ dự án 26/11/2026 chuẩn hoá quy trình mô hình + Phase + ngữ cảnh cho mọi phiên trên máy (`~/.claude/CLAUDE.md`
mục "Mô hình + chu trình Phase"; tsudev-standards v8.1.0 `AGENT_PROTOCOL.md` mục 4.1-4.3). `CLAUDE.md` nạp vào MỌI
lượt của MỌI phiên; tài liệu Claude Code khuyến nghị dưới 200 dòng (dài hơn tốn token và giảm mức tuân thủ).
Hiện trạng: `CLAUDE.md` 383 dòng/30KB (mục "Gotcha cứng" dòng 187-363 chiếm ~176 dòng), `AGENTS.md` 260 dòng.

## 2. Việc cần làm + tiêu chí xong

- [x] Lên Opus (`EnterPlanMode`) lập phương án tách - KHÔNG được làm mất quy tắc nào.
- [x] `CLAUDE.md` còn dưới 200 dòng: giữ bản đồ, lệnh chạy, quy tắc cứng toàn repo, trỏ đường dẫn tới phần đã tách.
- [x] "Gotcha" theo vùng mã chuyển sang `.claude/rules/<vùng>.md` có frontmatter `paths:` (glob đúng vùng) - chỉ nạp
      khi agent đọc/sửa tệp khớp. Quy trình dùng thỉnh thoảng (deploy, phát hành) chuyển thành skill
      `.claude/skills/<tên>/SKILL.md` hoặc tài liệu trong `docs/` được trỏ tới.
- [x] Ghi chú chỉ dành cho người bảo trì: bọc `<!-- -->` (không tốn token).
- [x] Thêm mục `# Compact instructions` riêng của repo nếu có điều cần giữ khi nén (lệnh test, cổng kiểm...).

- [x] Kiểm chứng: `wc -l CLAUDE.md` < 200; mở phiên mới, `/memory` thấy rules; sửa thử 1 tệp trong vùng thấy rule nạp.
- [x] Ghi kết quả vào chính phiếu này, cập nhật STATE.

> 24/12/2026 (đối chiếu BG-0029) - vẫn MỞ: `CLAUDE.md` 391 dòng, chưa có `.claude/rules/`.

## Kết quả (24/12/2026)

- `CLAUDE.md` 391 ⇒ 195 dòng (31,5 ⇒ khoảng 15 KB). "Gotcha cứng" và quy ước theo vùng chuyển nguyên văn sang 7 tệp `.claude/rules/`; đã so từng dòng với bản
  cũ, chỉ khác các chỗ sửa vì lỗi thời: ruleset 14 check, `lib/services.ts`, trang tài khoản nằm ở `apps/console`, hai chế độ màu.
- `AGENTS.md` 316 ⇒ 225 dòng: phần gọi agent và chạy song song sang `docs/agent-song-song.md`. Còn trên 200 vì phần còn lại là quy tắc bắt buộc.
- Đã đo bằng phiên mới (Claude Code 2.1.358), dùng Read: `schema.prisma` nạp `co-so-du-lieu` + `dich-vu`; `trust-crypto/src/lib.rs` nạp `phat-hanh`;
  `team.tsx` nạp `giao-dien` + `frontend`. Mọi glob đều khớp ít nhất một tệp trong repo.
- Rule nạp theo công cụ Read, không theo Bash. `CLAUDE.md` có bảng chỉ tệp phải đọc và bản tóm tắt quy tắc cho các lệnh không mở tệp (deploy, migrate, push).
- Không tạo skill: quy trình deploy và phát hành đã có ở `docs/deployment.md`, `docs/release-signing.md`.
- Chưa mở `/memory` bằng tay; ba phép đo trên thay cho bước đó.
