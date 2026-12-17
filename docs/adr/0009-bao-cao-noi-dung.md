# ADR-0009: Báo cáo nội dung (Phase BCND)

- **Ngày**: 17/12/2026
- **Trạng thái**: **ĐÃ CHẤP NHẬN** (chủ dự án yêu cầu + uỷ quyền 17/12/2026: modal nổi đủ trường, trang quản lý theo dõi)
- **Liên quan**: Phase BCND ở `docs/PLAN.md`, `/rules#bao-cao`, `/privacy` (khác ADR-0009 của bộ quy ước `.standards/`)

## Bối cảnh

Nút "Báo cáo nội dung" ở `/blog/[slug]` chỉ là liên kết `/rules#bao-cao`: không bảng dữ liệu, không route, không nơi nào để
người kiểm duyệt thấy báo cáo. Cần một đường đủ vòng: người đọc báo cáo, MODERATOR+ xem và xử lý, có dấu vết.

## Quyết định

**Mô hình dữ liệu** (migration `20261217200000_bao_cao_noi_dung`): `ContentReport` (đích, lý do, mô tả, trạng thái, ghi chú xử lý)
và `ContentReportEvent` (nhật ký đổi trạng thái: ai, khi nào, ghi chú). Đích là `POST | DOC | PROJECT | APP | PROFILE` +
slug; tiêu đề được CHỤP lúc gửi vì đích có thể đổi tên hoặc bị gỡ sau đó. Trạng thái: `MOI → DANG_XU_LY → DA_XU_LY | BAC_BO`
(mở lại được). Đóng báo cáo BẮT BUỘC ghi chú.

**Ai thấy gì.** Gửi: bất kỳ ai (xác thực tuỳ chọn). Xem, lọc, xử lý: chỉ MODERATOR+ qua `requireModerator` (vai trò đọc từ DB,
fail closed, ép 2FA). Người gửi chỉ nhận một mã ngắn `BC-XXXXXX` để tra lại; không có trang công khai liệt kê báo cáo.

**Dữ liệu cá nhân - thu tối thiểu.** Email liên hệ là TUỲ CHỌN. KHÔNG lưu IP thô: chỉ `ipHash` là HMAC-SHA256 có muối theo
ngày (UTC), dùng riêng cho chống trùng và chống spam, không đảo ngược được và không nối được giữa các ngày. Không thu gì thêm
(không user-agent, không vị trí). Báo cáo đã đóng bị **xoá sau 180 ngày** kể từ lúc đóng (sự kiện xoá theo), ghi ở `/privacy`.

**Chống lạm dụng.** Turnstile kiểm Ở MÁY CHỦ (mã dùng chung ở `@tsumind/auth`, cùng chính sách với đăng ký: token sai thì
chặn, dịch vụ ngoài sập thì cho qua có log). Giới hạn 5 báo cáo/giờ/IP, 20 báo cáo/ngày/đích. Đích PHẢI tồn tại và đang
công khai (bài nháp hay slug lạ ⇒ 404, không lộ sự tồn tại). Trùng (cùng IP băm + đích + lý do trong 24 giờ) ⇒ 200 trả lại mã
cũ, không tạo bản ghi mới. BFF chuyển IP thật qua `x-tsu-client-ip` (từ `CF-Connecting-IP`); service CHỈ tin header đó khi
request mang internal token đúng.

## Phương án đã loại

- Lưu IP thô để tiện truy vết: thu thêm dữ liệu cá nhân không cần cho mục đích; băm theo ngày đủ cho chống spam.
- Gửi báo cáo qua email/Issue GitHub: không có trạng thái, không dấu vết, không lọc được, lộ email người gửi.
- Bắt đăng nhập mới được báo cáo: người đọc ẩn danh là nguồn báo cáo chính (vi phạm bản quyền, dữ liệu cá nhân).

## Hệ quả

- Route công khai ghi mới ⇒ phải nằm trong bảng tiền tố `backend-bundle` (`/api/reports`) và trong proxy BFF (PR2).
- Migration có bảng mới (không DROP): `db:migrate` lên Neon TRƯỚC khi gộp.
- Dọn quá hạn chạy lười (tối đa một lần mỗi giờ mỗi tiến trình, khi có lưu lượng báo cáo) - không cần cron riêng.
