# PHIẾU WEBSITE CHÍNH - TsuFiles: công bố tuyên bố liên tục khoá ký (DP-0005)

- **Mã phiếu**: WEB-0042
- **Từ**: `tsumind-org/tsufiles` - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 16/12/2026
- **Trạng thái**: ĐÃ XỬ LÝ
- **Sự kiện**: công bố tệp liên tục khoá ký (bộ quy ước, phiếu DP-0005)

## 1. Thông tin

| Trường       | Giá trị                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tệp tuyên bố | `docs/key-continuity/tsufiles.json` (SHA-256 `fc6f5132fcef71ac3f239b0e8cebef9305c8cb6a9eb2ad509e6acdbc5cb2098e`)                                                    |
| Chữ ký       | `tsufiles.json.tsufiles-updater.sig` (khoá chính), `tsufiles.json.tsufiles-updater-du-phong.sig` (khoá dự phòng), cùng thư mục                                      |
| Vân tay      | chính `sha256:f8fe2e047cf3349b67a7c8206492e83d351eafd25c08c9cf434af497db0bdaee`; dự phòng `sha256:ca8e991e958eae3358c3a6b9272e550bf055e98c5bde02c213f120d95e54dbd8` |
| Thuật toán   | ECDSA P-256 / SHA-256, chữ ký base64 r‖s (IEEE P1363)                                                                                                               |

## 2. Việc cần làm trên `tsumind.com`

- [x] Công bố tệp tuyên bố + hai chữ ký theo quy trình liên tục khoá của bộ quy ước (lấy từ `main` của `tsumind-org/tsufiles` sau khi PR
      thêm chữ ký gộp); kiểm `kiem-lien-tuc-khoa.py <tệp>` thoát 0 trước khi công bố.

## 3. Bài học rút ra

- README hướng dẫn ký ghi sai đường dẫn khoá dự phòng (tên thư mục cũ trước đổi tên): lệnh ký cho chủ dự án nên đối chiếu với tài liệu
  phát hành (`PHAT-HANH.md`) trước khi gửi.

## 4. Kết quả (phiên website chính điền)

- **Đã công bố**: lấy 3 tệp từ `main` của tsufiles (sau #345), SHA-256 tệp tuyên bố khớp phiếu, `kiem-lien-tuc-khoa.py` thoát 0
  (2/2 chữ ký) ⇒ đặt ở `/.well-known/tsumind/key-continuity/` + mục TsuFiles trên `/security` (`lib/keyContinuity.ts`). Lệnh kiểm cho
  người dùng là một dòng Windows PowerShell 5.1 có sẵn, khoá chính gõ thẳng trong lệnh (đã thử trên máy: True với tệp gốc, False khi sửa
  một byte; kiểm thêm khoá dự phòng bằng .NET: True); test đối chiếu khoá trong lệnh với `public_key` của tệp.
- **Ngày**: 16/12/2026 (lên production khi PR gộp + deploy)
