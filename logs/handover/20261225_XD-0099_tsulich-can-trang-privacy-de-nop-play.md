# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - TsuLich cần trang quyền riêng tư trên tsumind.com để nộp Google Play

- **Mã phiếu**: XD-0099
- **Từ**: tsumind-org/app-lich (máy `dell`) - **Đến**: tsumind-org/tsumind
- **Thời điểm**: 25/12/2026
- **Trạng thái**: ĐÓNG 25/12/2026
- **Ưu tiên / hạn**: cao - chặn việc nộp Google Play, mở từ 26/12/2026
- **AKB**: không

## 1. Bối cảnh

TsuLich đã tách biến thể `play` để nộp Google Play. `STORE_SUBMISSION.md` mục 3 buộc hồ sơ cửa hàng dùng địa chỉ
`https://tsumind.com/privacy/<ma>`; trang `/privacy` của website sản phẩm không thay được. Địa chỉ đó cho TsuLich chưa có.

## 2. Việc / đề xuất cụ thể

- [ ] Thêm trang `https://tsumind.com/privacy/tsulich`, trả 200, không cần đăng nhập.
- [ ] Nội dung khớp `https://lich.tsumind.com/privacy`. Nguồn: `apps/web/src/pages/privacy.astro` của app-lich, bản ngày 25/12/2026.
- [ ] Báo lại vào mục 7 khi trang đã lên.

Các ý phải có, vì tờ khai An toàn dữ liệu dựa vào đó:

- Không thu thập, không chia sẻ dữ liệu; không tài khoản, quảng cáo hay thống kê.
- Ghi chú chỉ nằm trong máy, mã hoá bằng khoá trong Android Keystore; xoá trong app hoặc gỡ app là hết.
- Bản Google Play chỉ dùng mạng để đọc danh sách phiên bản ở tsumind.com, kèm tên app, số phiên bản và kênh.
- Quyền: thông báo, đặt lại lời nhắc sau khi khởi động, truy cập mạng. Bản Google Play không có quyền cài ứng dụng.

## 3. Bằng chứng

```text
https://tsumind.com/privacy/tsulich   404   (đo 25/12/2026)
https://tsumind.com/terms             200
https://lich.tsumind.com/privacy      200
```

## 4. Bài học rút ra

- App nào sắp nộp cửa hàng nên đo địa chỉ `/privacy/<ma>` ngay lúc soạn hồ sơ. `tsumind.com/privacy/tsuscan` cũng đang 404.

## 5. Phương án và lý do (bắt buộc với phiếu XD)

| Phương án                                        | Ưu                                                | Nhược                         | Bên đề xuất              |
| ------------------------------------------------ | ------------------------------------------------- | ----------------------------- | ------------------------ |
| Dựng trang riêng trên tsumind.com                | Đúng chuẩn, địa chỉ ổn định khi sản phẩm đổi miền | Phải giữ hai trang khớp nhau  | app-lich                 |
| Chuyển hướng 301 sang `lich.tsumind.com/privacy` | Một nguồn nội dung, không lệch                    | Cần bộ quy ước xác nhận là đủ | app-lich, chấp nhận được |

## 6. Tiêu chí xong

- `curl -sL -o /dev/null -w '%{http_code}' https://tsumind.com/privacy/tsulich` trả 200 và nội dung là của TsuLich.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: chọn phương án trang riêng. Nội dung đối chiếu với manifest, `TaiVe.kt`, `KhoAnToan.kt` của app-lich `6006898`. Lên production ở `deploy-2026.12.25.7` (#817): trả 200 không cần đăng nhập, nội dung của TsuLich.
- **Lưu ý cho app-lich**: trang này ghi `privacy@tsumind.com`, trang ở `lich.tsumind.com/privacy` ghi `lienhe@tsumind.com`. `docs/store/google-play.md` mục 1 còn ghi "chưa có trang".
- **Ngày**: 25/12/2026
