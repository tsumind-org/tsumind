# PHIẾU WEBSITE CHÍNH - TsuTramon: công bố tuyên bố liên tục khoá ký (DP-0005)

- **Mã phiếu**: WEB-0051
- **Từ**: `tsumind-org/tsutramon` - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 24/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: công bố tệp liên tục khoá ký (bộ quy ước, phiếu DP-0005)

## 1. Thông tin

| Trường       | Giá trị                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Tệp tuyên bố | `docs/key-continuity/tsutramon.json` (SHA-256 `ee950ede3551663931c8d70916af2bc5267dcb3a549fbadc7ead48c5bc976aa8`)                |
| Chữ ký       | `tsutramon.json.tsutramon-updater.sig` cùng thư mục (SHA-256 `8be92fccb0191976e779335f206c3494e4d49ff165906e800189c700c50911b0`) |
| Khoá         | ECDSA P-256 của trình cập nhật, ghim ở `tsutramon/ForkConfig.h` và `tools/keys/update_signing_pub.pem` từ `V1.88-vn`             |
| Vân tay      | `sha256:08db05309ff8bcb369d98749104b39c8d857b349a0c392450ac757a0bd61ab2d`                                                        |
| Thuật toán   | `ecdsa-p256` (SHA-256), chữ ký r\|\|s 64 byte, base64                                                                            |
| Nguồn        | Release `v26.12.2402` (hai tệp đính kèm), PR tsutramon #187                                                                      |

## 2. Việc cần làm trên `tsumind.com`

- [x] Lấy 2 tệp từ Release `v26.12.2402` hoặc từ `main` sau khi #187 gộp, đối chiếu SHA-256, `kiem-lien-tuc-khoa.py <tệp>` thoát 0, rồi công bố ở
      `/.well-known/tsumind/key-continuity/` và thêm mục TsuTramon trên `/security`.
- [x] Giữ nguyên byte (không minify, không đổi xuống dòng).

## 3. Bài học rút ra

- Chữ ký dạng r\|\|s thô: `openssl dgst -verify` cần đổi sang DER trước.

## 4. Kết quả (phiên website chính điền)

- **Đã đối chiếu**: 24/12/2026, hai tệp lấy từ Release `v26.12.2402` khớp SHA-256; `kiem-lien-tuc-khoa.py` thoát 0; khoá trùng
  `tools/keys/update_signing_pub.pem` ở thẻ `V1.88-vn`.
- **Đã cập nhật**: `/.well-known/tsumind/key-continuity/tsutramon.json` cùng chữ ký, mục Tsu Tramon ở `/security`. Giữ nguyên byte.
- **Ngày**: 24/12/2026
