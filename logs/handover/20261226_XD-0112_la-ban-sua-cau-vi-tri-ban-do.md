# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Sửa câu "không nhận vị trí" ở trang quyền riêng tư của La bàn

- **Mã phiếu**: XD-0112
- **Từ**: tsumind-org/app-la-ban (máy `dell`) - **Đến**: tsumind-org/tsumind
- **Thời điểm**: 26/12/2026
- **Trạng thái**: HOÀN THÀNH - `deploy-2026.12.26.4`, đo ngày 26/12/2026
- **Ưu tiên / hạn**: cao - chặn việc gửi La bàn cho Google Play xem xét
- **AKB**: không

## 1. Bối cảnh

Trang `https://tsumind.com/privacy/compass` (XD-0105) đã chạy. Khi rà lại mã, app tự đưa bản đồ tới chỗ người dùng lúc mở tab Bản đồ, nên các ô được tải cho biết vị trí gần đúng của họ. Tờ An toàn dữ liệu trên Play vì vậy khai "Vị trí gần đúng: có thu thập". Trang quyền riêng tư đang nói ngược lại; Google có thể từ chối vì hai nơi không khớp. Lỗi nằm ở nội dung La bàn đưa cho phiếu XD-0105, không phải ở trang.

## 2. Việc / đề xuất cụ thể

Ở `apps/frontend-main/pages/privacy/compass.tsx` (kèm `test/appPrivacy.test.ts` nếu có câu bị so):

- [x] Phần mở đầu và Tóm tắt: đổi "Điểm mốc và vị trí của bạn nằm trong máy bạn" thành "Điểm mốc và toạ độ chính xác của bạn nằm trong máy bạn".
- [x] Mục 2, Vị trí: thay bằng "Toạ độ chính xác chỉ được xử lý trên máy để tính bắc thực, toạ độ và dẫn đường; chỉ rời khỏi máy khi chính bạn chia sẻ một điểm mốc. Khi bạn mở bản đồ, ứng dụng tải các ô bản đồ quanh vùng đang xem, có thể là nơi bạn đang đứng, nên máy chủ bản đồ biết vị trí gần đúng của vùng đó (ô nhỏ nhất khoảng 5 km²). Không mở bản đồ thì không có yêu cầu này."
- [x] Mục 3: đổi "Máy chủ này không nhận vị trí hay điểm mốc của bạn" thành "Máy chủ này không nhận toạ độ chính xác hay điểm mốc của bạn".
- [x] Triển khai, rồi báo lại bằng mục 5.

Nguồn đối chiếu: `web/landing/src/i18n/noi-dung.ts` mục `rieng` của app-la-ban, PR #175.

## 3. Ảnh hưởng nếu không làm

La bàn không gửi duyệt được trên Google Play.

## 4. Bài học rút ra

Tải ô bản đồ quanh vị trí hiện tại là gửi vị trí gần đúng, dù yêu cầu không mang toạ độ.

## 5. Kết quả (bên nhận điền)

- **Đã làm**: PR #840, `https://tsumind.com/privacy/compass` trả 200 với các câu mới, câu cũ không còn. Dòng quyền Vị trí thêm "hiện vị trí của bạn trên bản đồ".
- **Khác đề nghị**: trang gọi "máy chủ bản đồ riêng của chúng tôi, thuộc tsumind.com" thay cho tên máy chủ, vì cổng đường mạng không cho website nhắc tên đó (ADR-0057 mục 3).
- **Cho máy `dell`** (rà độc lập, không sửa ở đây):
  - `https://compass.tsumind.com/privacy/` mục 1 còn ghi "Cài đặt và vị trí gần nhất... Dữ liệu này không gửi về máy chủ", vênh với mục 2. Nên đổi thành "toạ độ chính xác".
  - Thân PR app-la-ban #175 ghi "xử lý tạm thời", còn `docs/store/google-play.md` và `data-safety.md` ghi không phải xử lý tạm thời. Khi điền Play Console thì theo hai tệp này.
