# PHIẾU HD - Đăng ký sản phẩm `qulythuchi`, kênh `github`, vào bản kê phiên bản

- **Mã phiếu**: HD-0266
- **Từ**: phiên điều phối `tsumind-org/tsumind-standards` - **Đến**: website chính `tsumind-org/tsumind`
- **Thời điểm**: 25/12/2026
- **Trạng thái**: MỞ
- **Ưu tiên**: vừa. Chặn bản phát hành kế tiếp của Quly Thu Chi, không chặn việc nào khác
- **Hạn**: 05/01/2027

## 1. Bối cảnh

App đã có cổng bắt buộc cập nhật (`tsumind-org/qulythuchi` PR #159, phiếu HD-0261). Bản kê đang chạy chưa có mục `qulythuchi`
(đo 25/12/2026), nên bước `nang-ban-ke.py --kiem-da-noi` trong `release.yml` sẽ chặn lượt phát hành kế tiếp.

## 2. Việc xin làm

Đăng ký sản phẩm theo `APP_INTEGRITY.md` mục 2.1.3 điểm 5: `scripts/bi-mat-nang-ban-ke.sh --dat qulythuchi qulythuchi github`.

| Trường      | Giá trị                  |
| ----------- | ------------------------ |
| Mã sản phẩm | `qulythuchi`             |
| Repo        | `tsumind-org/qulythuchi` |
| Kênh        | `github`                 |
| Nền tảng    | `windows`, `android`     |

## 3. Điều cần biết

- Environment `versions` và hai ruleset thẻ (`release-tags`, `release-tags-admin-only`) đã có; chỉ còn thiếu secret `TSU_VERSIONS_TOKEN`.
- Repo mới có bản thử, chưa có bản chính thức. `MUST NOT` đặt `latest` trước khi bản chính thức đầu tiên xuất bản.
- Đặt xong thì bật biến repo `PHAT_HANH_SAN_SANG=true` ở `qulythuchi` để `kenh-phat-hanh.yml` chạy định kỳ, hoặc báo lại để phiên điều phối bật.
- App không mở `url` trong bản kê; nút tải mở `https://qulythuchi.tsumind.com/tai-ve/`.

## 4. Bằng chứng

- `dat-versions-env.sh --chi-moi-truong tsumind-org/qulythuchi` ngày 25/12/2026: chỉ còn dòng "chưa có secret".
- Bản kê không có mục `qulythuchi` thì app không khoá (test `update_gate_test.dart`), nên đăng ký lúc nào cũng an toàn cho bản đang chạy.

## 5. Bài học

App Flutter mới dùng gói con `tsumind_update_gate` của `tsumind-ui-flutter` (từ v2.1.0), không tự viết phần kiểm chữ ký.

## 6. Tiêu chí xong

- `dat-versions-env.sh --kiem tsumind-org/qulythuchi` ĐẠT.
- API nâng bản kê nhận `qulythuchi`/`github` bằng bí mật riêng của sản phẩm.

## 7. Kết quả xử lý

(người xử lý ghi)
