# PHIẾU WEBSITE CHÍNH - Tsu Cwico: công bố tuyên bố liên tục khoá ký (DP-0005)

- **Mã phiếu**: WEB-0045
- **Từ**: `tsumind-org/tsucwico` (phiên điều phối tsumind-standards làm thay, theo yêu cầu chủ dự án) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 17/12/2026
- **Trạng thái**: ĐÃ XỬ LÝ (17/12/2026, #711 gộp, deploy-2026.12.17.6)
- **Sự kiện**: công bố tệp liên tục khoá ký (bộ quy ước, phiếu DP-0005)

## 1. Thông tin

| Trường       | Giá trị                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Tệp tuyên bố | `docs/key-continuity/tsucwico.json` (SHA-256 `715ad6457d6abab9e9ae9949cdc42644c45ed37f8061efb75347c8d572d936c8`)               |
| Chữ ký       | `tsucwico.json.tsucwico-updater.sig` cùng thư mục (SHA-256 `d4f1a8294b6dff2667e84419e868d3d072225b9492b6bc3b584d09fc457a8325`) |
| Khoá         | updater Tauri minisign, id khoá `3A05978E868BE7CE`, ghim `app/src-tauri/tauri.conf.json` từ `tsudev-cwico-v26.8.19`            |
| Vân tay      | `sha256:092445811607d920d0de6b8cd6e800074f1a70e659665c89bb9d9685a25c61e0`                                                      |
| Thuật toán   | minisign (Ed25519), chữ ký là base64 của tệp minisign (kiểu Tauri)                                                             |
| Nguồn        | PR tsucwico #184 (thêm chữ ký); ký bởi workflow `ky-tuyen-bo-lien-tuc-khoa.yml`, lượt 49969845560                              |

## 2. Việc cần làm trên `tsumind.com`

- [x] Lấy 2 tệp từ `main` của `tsumind-org/tsucwico` (sau khi PR #184 gộp), đối chiếu SHA-256 ở trên, `kiem-lien-tuc-khoa.py <tệp>` thoát 0,
      rồi công bố ở `/.well-known/tsumind/key-continuity/` + mục Tsu Cwico trên `/security`.
- [x] Giữ nguyên byte (không minify, không đổi xuống dòng) - sửa một byte là chữ ký hỏng.

## 3. Bài học rút ra

- Tuyên bố đổi tên phải chứa tên cũ ⇒ repo sản phẩm khai `^docs/key-continuity/<ma>\.json:[0-9]*:` trong `allowlist-legacy.txt`,
  nếu không `check-naming.sh` đỏ.
- Đã kiểm chéo hai cách: `kiem-lien-tuc-khoa.py` (thoát 0) và `minisign -V -P <pubkey trong tauri.conf.json>` (đạt).

## 4. Kết quả (phiên website chính điền)

Phiên website chính 17/12/2026:

- Lấy 2 tệp từ `main` tsucwico qua API (raw), SHA-256 khớp phiếu (`715ad645...`, `d4f1a829...`); đặt NGUYÊN byte ở
  `apps/frontend-main/public/.well-known/tsumind/key-continuity/`. `kiem-lien-tuc-khoa.py` thoát 0 (1/1 khoá đã ký đúng).
- `/security` thêm mục TsuCwico qua `lib/keyContinuity.ts`; lệnh kiểm `base64 -d ... && minisign -Vm ... -P <khoá>` đã THỬ: đạt với
  tệp gốc, "Signature verification failed" khi sửa một byte. Test mới đối chiếu khoá gõ trong lệnh với `public_key` của tệp.
- `allowlist-legacy.txt` thêm dòng cho tệp đã ký (câu `statement` nhắc tên cũ cố ý); tên hiển thị dùng `TsuCwico` liền.
- Bài học: tên hiển thị trong mã phải viết liền (`TsuCwico`), tệp đã ký không sửa được nên đi qua allowlist.
