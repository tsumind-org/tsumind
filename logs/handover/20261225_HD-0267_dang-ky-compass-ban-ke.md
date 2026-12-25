# PHIẾU HD - Đăng ký `compass` (app La bàn) vào bản kê phiên bản

- **Mã phiếu**: HD-0267
- **Từ**: phiên điều phối `tsumind-org/tsumind-standards` - **Đến**: website chính `tsumind-org/tsumind`
- **Thời điểm**: 25/12/2026
- **Trạng thái**: MỞ
- **Ưu tiên**: vừa. Chặn bản phát hành kế tiếp của La bàn, không chặn việc nào khác
- **Hạn**: 15/01/2027

## 1. Bối cảnh

App La bàn đã có cổng bắt buộc cập nhật (`app-la-ban` PR #153, phiếu LO-0072). Bản kê đang chạy chưa có mục `compass`, nên script
phát hành của app sẽ dừng ở bước `nang-ban-ke.py --kiem-da-noi`.

## 2. Việc xin làm

Đăng ký theo `APP_INTEGRITY.md` mục 2.1.3 điểm 5:

| Mã sản phẩm | Repo                     | Kênh             | Nền tảng  |
| ----------- | ------------------------ | ---------------- | --------- |
| `compass`   | `tsumind-org/app-la-ban` | `github`, `play` | `android` |

```bash
scripts/bi-mat-nang-ban-ke.sh --dat compass app-la-ban github,play
```

## 3. Điều cần biết

- Repo `app-la-ban` phát hành từ máy (`tools/build/phat-hanh-apk.sh`), chưa có Environment `versions`: phiên điều phối tạo Environment
  trước, báo lại rồi mới chạy lệnh trên.
- App mới có bản thử, bản đó chưa có cổng. `MUST NOT` đặt `latest` trước khi bản có cổng đầu tiên xuất bản.
- App không mở `url` trong bản kê, nút tải mở `https://compass.tsumind.com/tai-ve/`.

## 4. Bằng chứng

- Đọc `versions.json` ngày 25/12/2026: không có mục `compass`.

## 5. Tiêu chí xong

- API nâng bản kê nhận `compass` bằng bí mật riêng của sản phẩm.

## 6. Kết quả xử lý

(người xử lý ghi)
