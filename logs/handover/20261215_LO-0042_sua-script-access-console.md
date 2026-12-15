# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - `scripts/cloudflare-access-console.sh` có thể gỡ `console.tsumind.com` khỏi Access

- **Mã phiếu**: LO-0042
- **Từ**: tsumind-org/tsumind-standards (phiên điều phối) - **Đến**: tsumind-org/tsumind (website chính)
- **Thời điểm**: 15/12/2026
- **Trạng thái**: ĐÓNG (PR sửa script, chờ gộp)
- **Ưu tiên / hạn**: trung bình - chưa gây sự cố (script không được chạy), nhưng chạy lại là hạ bảo vệ trạm điều hành
- **Liên quan**: XD-0069 (đã ĐÓNG ở tsumind-standards - ứng dụng Access đã đổi tên "TsuMIND console" qua API)

## 1. Bối cảnh

Làm XD-0069, phiên điều phối đọc `scripts/cloudflare-access-console.sh` và KHÔNG dùng nó vì hai lỗi:

- `DOMAIN` mặc định còn `console.tsudev.com`.
- Lệnh `PUT` ứng dụng không gửi `destinations` ⇒ Cloudflare thay danh sách đích bằng mỗi `domain` ⇒ `console.tsumind.com` rơi khỏi lớp bảo vệ
  Access (trạm điều hành mở công khai).

Hiện trạng đúng (đo 15/12/2026 sau XD-0069): một ứng dụng self_hosted tên "TsuMIND console", destinations `console.tsudev.com` +
`console.tsumind.com`, một policy allow "Người điều hành (danh sách email)"; cả hai tên miền 302 về `purple-cake-8f2a.cloudflareaccess.com`.

## 2. Việc

- [x] `DOMAIN` mặc định `console.tsumind.com`; tên ứng dụng mặc định "TsuMIND console".
- [x] `PUT` theo kiểu đọc-sửa-ghi: GET ứng dụng, giữ `destinations`, `policies` (id + precedence) và các trường khác, chỉ đổi trường cần đổi;
      sau PUT GET lại đối chiếu AUD/destinations/policy, lệch ⇒ báo lỗi (mẫu: phiên điều phối dùng kịch bản cùng logic cho XD-0069).
- [x] Chế độ mặc định chỉ đọc, ghi cần cờ rõ ràng; không in token.
- [x] Test (http giả) ca "PUT phải giữ cả hai destinations".

## 3. Bài học rút ra

API "thay thế" (PUT) của Cloudflare Access thay cả danh sách đích: script ghi cấu hình bảo mật phải đọc-sửa-ghi và kiểm lại sau khi ghi.

## 4. Kết quả (phiên nhận điền)

- **Đã làm**: `DOMAIN` mặc định `console.tsumind.com`; tìm ứng dụng theo `domain` HOẶC `destinations`; thân PUT dựng bằng
  `scripts/access_app_body.py body` từ GET hiện tại (giữ destinations, policies id+precedence, mọi trường khác; bỏ trường
  chỉ-đọc; thêm tên miền yêu cầu nếu thiếu); sau ghi GET lại + `verify` (mất destination / AUD đổi / mất policy ⇒ thoát 1).
  Mặc định vẫn chỉ đọc (`--ap-dung` mới ghi), xem trước in danh sách đích sẽ ghi. Thêm: token đọc từ biến môi trường trước
  (chạy được qua `tsu-kv chay`); tệp token thiếu không còn thoát im lặng mã 2 (`pipefail`). Test
  `apps/console/test/accessScript.test.ts` (9 ca, gồm "PUT phải giữ cả hai destinations"). Chưa chạy với API thật: máy không
  có bó token Access trong `tsu-kv` (chỉ có `cloudflare-tsumind-chi-doc`).
- **Ngày**: 15/12/2026
