# PHIẾU HD - Đăng ký `qulythuchi` và `sounddb` vào bản kê phiên bản

- **Mã phiếu**: HD-0266
- **Từ**: phiên điều phối `tsumind-org/tsumind-standards` - **Đến**: website chính `tsumind-org/tsumind`
- **Thời điểm**: 25/12/2026
- **Trạng thái**: ĐÓNG 25/12/2026
- **Ưu tiên**: vừa. Chặn bản phát hành kế tiếp của Quly Thu Chi và Sound Db, không chặn việc nào khác
- **Hạn**: 05/01/2027

## 1. Bối cảnh

Các app đã có cổng bắt buộc cập nhật (`qulythuchi` PR #159, `sound-db` PR #127, phiếu HD-0261). Bản kê đang chạy chưa có mục của
hai app này (đo 25/12/2026), nên bước `nang-ban-ke.py --kiem-da-noi` trong `release.yml` sẽ chặn lượt phát hành kế tiếp.

## 2. Việc xin làm

Đăng ký theo `APP_INTEGRITY.md` mục 2.1.3 điểm 5, dùng `--khong-deploy` cho lượt đầu để chỉ deploy một lần:

| Mã sản phẩm  | Repo                     | Kênh             | Nền tảng             |
| ------------ | ------------------------ | ---------------- | -------------------- |
| `qulythuchi` | `tsumind-org/qulythuchi` | `github`         | `windows`, `android` |
| `sounddb`    | `tsumind-org/sound-db`   | `github`,`scoop` | `windows`, `android` |

```bash
scripts/bi-mat-nang-ban-ke.sh --dat qulythuchi qulythuchi github --khong-deploy
scripts/bi-mat-nang-ban-ke.sh --dat sounddb sound-db github,scoop --khong-deploy
scripts/bi-mat-nang-ban-ke.sh --dat tsucontact tsucontact github,scoop,winget
```

## 3. Điều cần biết

- Bổ sung 25/12/2026: `tsucontact` (repo `tsumind-org/tsucontact`, kênh `github`, `scoop`, `winget`, chỉ `windows`), PR #80 của repo đó.
  Bản chính thức mới nhất 26.11.2201 chưa có cổng nên nâng `latest` không khoá ai. Ruleset thẻ `v*` của repo này còn thiếu, chủ dự án tạo.
- Environment `versions` đã có ở cả hai repo; chỉ còn thiếu secret `TSU_VERSIONS_TOKEN`.
- `qulythuchi` mới có bản thử. `MUST NOT` đặt `latest` trước khi bản chính thức đầu tiên xuất bản.
- `sounddb` đã có bản chính thức 26.12.1101 nhưng bản đó chưa có cổng, nên nâng `latest` không khoá ai.
- Đặt xong thì báo lại, phiên điều phối bật biến repo `PHAT_HANH_SAN_SANG=true` để `kenh-phat-hanh.yml` chạy định kỳ.
- Hai app không mở `url` trong bản kê; nút tải mở trang tải trên website của từng app.

## 4. Bằng chứng

- `dat-versions-env.sh --chi-moi-truong` ngày 25/12/2026 ở cả hai repo: chỉ còn dòng "chưa có secret".
- Bản kê không có mục của app thì app không khoá (test của gói `tsumind_update_gate`), nên đăng ký lúc nào cũng an toàn.

## 5. Bài học

App Flutter mới dùng gói con `tsumind_update_gate` của `tsumind-ui-flutter` (từ v2.1.0), không tự viết phần kiểm chữ ký.

## 6. Tiêu chí xong

- `dat-versions-env.sh --kiem` ĐẠT cho cả hai repo.
- API nâng bản kê nhận từng sản phẩm bằng bí mật riêng của sản phẩm đó.

## 7. Kết quả xử lý

- 25/12/2026: chủ dự án chạy ba lệnh ở mục 2, Render deploy `dep-dcms01vb9u1s73eenbs0` live. Bí mật không in ra.
- `dat-versions-env.sh --kiem`: `qulythuchi` ĐẠT, `sound-db` ĐẠT, `tsucontact` TRƯỢT vì chưa có ruleset thẻ `v*` (chủ dự án tạo).
- API nâng bản kê từ chối lượt gọi không có bí mật (401) ở cả 6 cặp sản phẩm và kênh.
- API nhận đúng bí mật riêng: `sound-db` run 51699256016 xanh, bản kê công khai có `sounddb` 26.12.1101 ở `github` và `scoop`.
- Phần còn lại ở repo app, phiên điều phối theo: `qulythuchi` chờ gộp PR #159, `tsucontact` chờ ruleset thẻ `v*`. Hai app này chưa đo lượt nâng.
