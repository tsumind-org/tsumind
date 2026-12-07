# PHIẾU XOAY KHOÁ XK-0005 - token bot báo động Telegram lộ qua ảnh chụp

- **Mã phiếu**: XK-0005
- **Trạng thái**: ĐÓNG (xoay xong 08/12/2026 00:04)
- **Người phát hiện**: agent phiên tsudev (Claude) - **Thời điểm**: 08/12/2026 ~00:01
- **Mức độ**: Thấp-Vừa (bot chỉ GỬI báo động vào một chat riêng; kẻ có token đọc được tin đến bot, gửi tin giả mạo báo động)
- **Căn cứ**: `SECURITY_BASELINE.md` mục 12.3; phiếu cha XK-0001 nhóm C

> **KHÔNG ghi giá trị bí mật, kể cả một phần, vào phiếu này.**

## 1. Bí mật

| Tên biến / loại      | Dịch vụ + phạm vi                      | Nơi lưu                                       | Nơi đang dùng                 |
| -------------------- | -------------------------------------- | --------------------------------------------- | ----------------------------- |
| `TELEGRAM_BOT_TOKEN` | Bot `@tsudev_canh_site_bot` (báo động) | `~/.config/tsumind/telegram-tsumind-canh.env` | Worker `tsudev-newsroom-cron` |

## 2. Lộ ở đâu, khi nào

- 08/12/2026 ~00:01: chủ dự án gửi ảnh chụp chat @BotFather vào phiên agent để xác nhận đã Revoke; ảnh hiện NGUYÊN VĂN token mới (vừa
  xoay lúc 23:47 ở XK-0001 nhóm C) ⇒ token nằm trong lịch sử hội thoại + tệp ảnh tạm của phiên.

## 3. Việc đã làm

- [x] Huỷ tệp ảnh tạm (`shred -u`) ngay khi thấy.
- [x] Chủ dự án Revoke lại ở @BotFather; agent nhận token mới qua `tsu-nhan-bi-mat` (clipboard, không qua chat, xoá clipboard + Win+V).
- [x] Lần nhận đầu bắt nhầm token đã lộ (còn sống lúc chép, Revoke sau đó) ⇒ đối chiếu trong shell "khác token lộ" bắt được ⇒ nhận lại.
- [x] Token mới: khác token lộ, `getMe` ok; token lộ `getMe` = false (đã chết).
- [x] PUT `TELEGRAM_BOT_TOKEN` vào Worker qua Cloudflare API (tầng 1), `sendMessage` tin thử tới chat riêng ok (00:04).
- [ ] 👤 Xoá các tin @BotFather có chứa token trong lịch sử Telegram.

## 4. Kết quả

- 08/12/2026 00:04 - `TELEGRAM_BOT_TOKEN` - C - Worker `tsudev-newsroom-cron` - `getMe` + tin thử - cũ: CÓ (Revoke, `getMe` false) - chủ
  dự án + agent

## Bài học rút ra

- Ảnh chụp màn hình để "xác nhận" là đường lộ bí mật dễ bỏ sót: BotFather, trang API key, dashboard in giá trị ngay trong tin trả lời.
  Hướng dẫn cho chủ dự án phải nói rõ "che dòng token trước khi chụp".
- `tsu-nhan-bi-mat --kiem getMe` chỉ chứng minh token SỐNG lúc chép, không chứng minh là token MỚI: sau một lần xoay luôn so trong shell
  với token đã biết lộ (`[ "$A" != "$B" ]`) rồi mới đặt.
- Khoảng ~3 phút (00:01-00:04) Worker giữ token đã chết ⇒ báo động không gửi được; chấp nhận được vì không có thay thế `_PREV` cho Telegram.
