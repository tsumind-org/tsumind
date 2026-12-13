# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Bí mật nâng bản kê phiên bản riêng TỪNG sản phẩm (thay một bí mật chung)

- **Mã phiếu**: HD-0065
- **Từ**: `tsumind-org/tsufiles` (phiên `tsufiles-c6`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 09/12/2026
- **Trạng thái**: HOÀN THÀNH (13/12/2026)
- **Ưu tiên / hạn**: vừa - nên xong trước đợt áp dụng KN-0050 (mọi repo đặt secret `TSU_VERSIONS_TOKEN`)
- **AKB**: không
- **Chủ dự án**: ủy quyền 09/12/2026 cho agent chọn phương án tối ưu, cấu hình đầy đủ và đồng bộ toàn hệ.
- **Phiếu liên quan**: KN-0050 (gửi `tsumind-standards`), XD-0040, WEB-0015

## 1. Bối cảnh

`POST /api/pipeline/versions/<sản phẩm>/<kênh>` (`services/content-service/src/index.ts` ~3524-3640) xác thực bằng MỘT bí mật chung
`VERSIONS_RAISE_TOKEN` cho MỌI sản phẩm. KN-0050 đề xuất mọi repo có `app-integrity.json` giữ bí mật này (Environment `versions`) để CI tự
nâng `latest` sau Publish. Khi đó cùng một giá trị nằm ở N repo ⇒ lộ ở BẤT KỲ repo nào (workflow bị chèn mã, log, Action bên thứ ba bị chiếm)
là nâng được `latest` của MỌI sản phẩm. Máy chủ đo URL tải được + URL chứa số bản nên chỉ nâng được tới bản đã phát hành thật, nhưng vẫn
nâng SỚM được kênh chưa có bản (vd. `scoop`/`winget` trước khi bucket/kho có) ⇒ người dùng kênh đó bị khoá mà không có gì để cập nhật (lỗi
nghiêm trọng nhất của `APP_INTEGRITY.md` 2.1), và xoay bí mật phải làm ở N repo cùng lúc.

## 2. Đề xuất cụ thể

- [ ] Xác thực theo sản phẩm: bảng (DB hoặc biến môi trường dạng danh sách) `<ma-san-pham> → SHA-256(bí mật)`; `POST .../<sp>/<kênh>` chỉ
      nhận bí mật của đúng `<sp>`; so thời gian hằng như hiện tại; bí mật < 32 byte ⇒ không nhận; `TrustAuditLog` ghi sản phẩm của bí mật.
- [ ] (Nên có) phạm vi kênh theo bí mật (vd. tsufiles: `github`, `scoop`).
- [ ] Giai đoạn chuyển: bí mật chung còn nhận tới hạn ghi rõ, mỗi lượt dùng ghi cảnh báo kiểm toán (biết repo nào chưa chuyển), rồi gỡ.
- [ ] Sinh + phân phối: phiên điều phối sinh bí mật ngẫu nhiên từng sản phẩm, lưu `~/.config/tsumind/versions-raise-<sp>.env` (600), đặt lên
      máy chủ + Environment `versions` của repo bằng script KN-0050 (không in giá trị); tsudisk + tsufiles (đang dùng bí mật chung) chuyển trước.
- [ ] Cập nhật `docs/release-signing.md` (mục nâng `latest`) và báo kết quả cho KN-0050 để bộ quy ước ghi đúng nguồn bí mật.

## 3. Bằng chứng

- `services/content-service/src/index.ts` ~3530: `const VERSIONS_RAISE_TOKEN = process.env.VERSIONS_RAISE_TOKEN || ''` - một giá trị cho mọi
  `<sản phẩm>` của đường `pipeline/versions`.
- tsudisk và tsufiles (đặt 09/12/2026) đều giữ cùng giá trị ở Environment `versions`.

## 4. Bài học rút ra

- Bí mật dùng chung nhiều repo: bán kính ảnh hưởng = toàn hệ, chi phí xoay = N repo. Tài nguyên phân tách được theo sản phẩm (ở đây máy chủ là
  của mình) thì bí mật cũng nên phân tách - cùng tinh thần ADR-0003 tầng 2.

## 5. Phương án và lý do

| Phương án                                                                         | Ưu                                                                         | Nhược                                                | Bên đề xuất  |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- | ------------ |
| A. Bí mật riêng từng sản phẩm, map phía máy chủ (chọn, làm ngay)                  | Lộ một repo chỉ ảnh hưởng một sản phẩm; xoay độc lập; kiểm toán biết nguồn | Thêm N bí mật (script lo)                            | tsufiles     |
| B. Giữ bí mật chung                                                               | Đơn giản                                                                   | Bán kính toàn hệ, xoay N repo                        | hiện trạng   |
| C. OIDC GitHub Actions (máy chủ kiểm JWT, claim `repository`/`ref`/`environment`) | Không còn bí mật dài hạn ở repo (SECURITY_BASELINE 12.4 ưu tiên OIDC)      | Máy chủ lấy JWKS GitHub + kiểm claim, nhiều việc hơn | đích dài hạn |

Khuyến nghị: làm A ngay; ghi C thành Phase sau.

## 6. Tiêu chí xong

- Máy chủ từ chối bí mật của sản phẩm khác (test); tsudisk + tsufiles chạy bằng bí mật riêng (409 `version_not_newer` khi đã nâng = xác thực
  đúng); bí mật chung có hạn gỡ; `docs/release-signing.md` cập nhật; báo KN-0050.

## 7. Kết quả (phiên nhận điền)

- Phương án A đã làm: PR #627 gộp `90630fa9`, Render live 13/12. `docs/release-signing.md` cập nhật.
- Bí mật riêng đã cấp: tsudisk, tsufiles, tsucwico (`github,scoop,winget`), tsuscan (`github,play`) - Environment `versions`.
- Đo production: xác thực đúng sản phẩm đạt (400 `url_required`, không ghi gì); bí mật sản phẩm khác 401; kênh ngoài danh sách 403.
  CHƯA đo: một lượt workflow thật ở repo sản phẩm (sẽ chạy ở lần phát hành kế; lỗi 401 ⇒ chạy lại script cho sản phẩm đó).
- Bí mật chung còn nhận tới 15/01/2027 cho sản phẩm chưa có mục riêng (vd. tsutmylink). Báo bộ quy ước: HD-0210.
