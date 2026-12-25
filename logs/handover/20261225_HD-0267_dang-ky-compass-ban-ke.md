# PHIẾU HD - Đăng ký `tsuswico` và `compass` vào bản kê phiên bản

- **Mã phiếu**: HD-0267
- **Từ**: phiên điều phối `tsumind-org/tsumind-standards` - **Đến**: website chính `tsumind-org/tsumind`
- **Thời điểm**: 25/12/2026
- **Trạng thái**: `tsuswico` XONG 25/12/2026; `compass` đã đăng ký, chờ lượt nâng đầu
- **Ưu tiên**: cao với `tsuswico` (từ 01/01/2027 cổng phát hành chặn), vừa với `compass`
- **Hạn**: `tsuswico` 31/12/2026, `compass` 15/01/2027

## 1. Bối cảnh

App La bàn đã có cổng bắt buộc cập nhật (`app-la-ban` PR #153, phiếu LO-0072). Bản kê đang chạy chưa có mục `compass`, nên script
phát hành của app sẽ dừng ở bước `nang-ban-ke.py --kiem-da-noi`.

## 2. Việc xin làm

Đăng ký theo `APP_INTEGRITY.md` mục 2.1.3 điểm 5:

| Mã sản phẩm | Repo                     | Kênh              | Nền tảng  |
| ----------- | ------------------------ | ----------------- | --------- |
| `tsuswico`  | `tsumind-org/tsuswico`   | `github`, `scoop` | `windows` |
| `compass`   | `tsumind-org/app-la-ban` | `github`, `play`  | `android` |

```bash
scripts/bi-mat-nang-ban-ke.sh --dat tsuswico tsuswico github,scoop --khong-deploy
scripts/bi-mat-nang-ban-ke.sh --dat compass app-la-ban github,play
```

## 3. Điều cần biết

- Environment `versions` đã tạo ở cả hai repo ngày 25/12/2026, chỉ còn thiếu secret.
- Repo `app-la-ban` phát hành từ máy (`tools/build/phat-hanh-apk.sh`), chưa có workflow nâng kênh.
- `tsuswico` hiện hỏi bản mới ở GitHub, chưa đọc bản kê; nâng `latest` không khoá ai.
- App mới có bản thử, bản đó chưa có cổng. `MUST NOT` đặt `latest` trước khi bản có cổng đầu tiên xuất bản.
- App không mở `url` trong bản kê, nút tải mở `https://compass.tsumind.com/tai-ve/`.

## 4. Bằng chứng

- Đọc `versions.json` ngày 25/12/2026: không có mục `tsuswico`, `compass`.

## 5. Tiêu chí xong

- API nâng bản kê nhận từng sản phẩm bằng bí mật riêng của sản phẩm đó.

## 6. Kết quả xử lý

- 25/12/2026: chủ dự án chạy hai lệnh ở mục 2, Render deploy `dep-dcmt2rivcj2c73bo7dp0` live. `dat-versions-env.sh --kiem`: cả hai repo ĐẠT.
- API trả 401 khi không có bí mật ở cả 4 cặp sản phẩm và kênh.
- `tsuswico`: run 51708043249 xanh, bản kê công khai có 26.11.2201 ở `github` và `scoop`.
- `compass`: chưa nâng, chờ bản đầu tiên có cổng xuất bản. Nâng được thì đóng phiếu.
