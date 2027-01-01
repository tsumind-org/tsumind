# PHIẾU HD-0026 - `catalog.json` của kho gói thêm trường `paused` (Linux tạm dừng)

- **Mã phiếu**: HD-0026 (`HD` hợp đồng dùng chung) - **Từ**: linux-packages - **Đến**: tsumind (website chính)
- **Thời điểm**: 05/12/2026 - **Trạng thái**: ĐÓNG - **Ưu tiên**: thấp

## 1. Bối cảnh

ADR-0009 bộ quy ước tạm dừng Linux (trừ Lotus Share). Gói đã phát hành vẫn ở kho APT/RPM nhờ `dongBang` trong `products.json`
của linux-packages. Phiếu HD-0024 (sound-db) đề nghị đánh dấu tạm dừng trong `catalog.json`.

## 2. Thay đổi hợp đồng

- `https://pkg.tsumind.com/catalog.json` (`schema` vẫn là `1`, chỉ THÊM trường): mỗi phần tử `packages[]` có `paused` (bool).
- `paused: true` = nền tảng Linux của app đang tạm dừng: gói vẫn cài được bằng `apt`/`dnf`, nhưng không có bản mới.
  Hiện có: `tsudev-files`, `tsudev-luyen-go-phim`, `tsudev-sound-db`. `lotus-share`: `false`.
- Có hiệu lực từ lượt `xuat-ban` kế của linux-packages (PR linux-packages "catalog paused").

## 3. Việc cho website chính

- [x] Đối chiếu `/apps` và `install.sh`: gói có `paused: true` nên ghi rõ "Linux tạm dừng" (hoặc ẩn lệnh cài mới, tuỳ website chính
      quyết định). Không bắt buộc: bỏ qua trường lạ thì vẫn chạy đúng như trước.

## 4. Bài học rút ra

- Thêm trường mới vào giao diện máy đọc mà giữ nguyên `schema` để người dùng cũ không gãy; chỉ tăng `schema` khi đổi/bỏ trường.

## 7. Kết quả (phiên nhận điền)

- 02/01/2027: chọn cách ẩn. Đo `https://tsumind.com/apps`: lệnh cài Linux theo sản phẩm chỉ còn `lotus-share` (`paused: false`);
  các gói `paused: true` trong `catalog.json` không có lệnh cài trên trang. `install.sh` giữ nguyên, gói cũ vẫn cài được theo tên.
