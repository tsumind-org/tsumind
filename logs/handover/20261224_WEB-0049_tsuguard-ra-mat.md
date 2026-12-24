# PHIẾU WEBSITE CHÍNH - Tsu Guard: ra mắt bản đầu 26.12.2401

- **Mã phiếu**: WEB-0049
- **Từ**: `tsumind-org/tsuguard` (phiên "Tiến độ PLAN.md và STATE.md") - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 24/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: ra mắt
- **Liên quan**: thay phần trạng thái và tải về của WEB-0050

## 1. Thông tin sản phẩm

Như WEB-0050 mục 1, không đổi.

## 2. Nền tảng và tải về

| Nền tảng | Trạng thái hiển thị                       | Phiên bản + ngày       | Kênh tải                                                                                                                                                                         |
| -------- | ----------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Windows  | Có trên Windows (kèm phần chạy trong WSL) | 26.12.2401, 24/12/2026 | `https://guard.tsumind.com/#tai-ve`; `scoop bucket add tsumind https://tsumind.com/git/scoop-bucket` rồi `scoop install tsumind/tsuguard`. CHƯA có winget, không ghi lệnh winget |

## 3. Việc cần làm trên `tsumind.com`

- [x] `/apps`: đổi thẻ Tsu Guard từ chưa phát hành sang có trên Windows, dẫn tới `https://guard.tsumind.com`

## 4. Ghi chú phát hành ngắn

Bản phát hành đầu tiên: chặn bí mật trước khi lộ qua Git, trợ lý AI, dòng lệnh và lệnh xuất bản; kiểm tư thế máy theo lịch; dùng được cả trong WSL.

## 5. Bài học rút ra

- Trang có liên kết "Mã nguồn tương ứng" trỏ gói lưu của GitHub thì `quet-lien-ket-web.py` trượt sau deploy, trong khi cổng cục bộ vẫn đạt. Cách đã làm: lúc build dùng
  `git archive` đúng commit phát hành, đặt gói trong `dist/download/` (mẫu `website/scripts/ma-nguon.mjs` của tsuguard).

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: 24/12/2026, `guard.tsumind.com` 200, bản 26.12.2401, bộ cài x64 và lệnh Scoop khớp phiếu, chưa có winget
- **Đã cập nhật**: thẻ `guard` ở `/apps` (nhóm Hệ thống, vì danh bạ chưa có nhóm bảo mật), trang `/apps/guard`, `/apps/tsuguard` chuyển hướng sang đó, `homepage` trong `metadata.json`
- **Ngày**: 24/12/2026
