# PHIẾU WEBSITE CHÍNH - Hợp Nhất Hình Tròn: ra mắt

- **Mã phiếu**: WEB-0074
- **Từ**: `TsuGameLabs/tsumind-hop-nhat-hinh-tron` (máy dell) - **Đến**: `tsumind-org/tsumind`
- **Trạng thái**: MỞ
- **Sự kiện**: ra mắt, phát hành phiên bản 1.0.0 cho Android (02/01/2027)

## Thông tin
- Website: https://game.tsumind.com/hop-nhat-hinh-tron/ đã có nút tải thật (APK arm64-v8a và armeabi-v7a, Android 7.0 trở lên).
- Bản kê phiên bản: `latest` của `hop-nhat-hinh-tron` đã nâng lên 1.0.0.
- Tên, câu mô tả, ảnh và biểu tượng giữ nguyên.

## Việc cần làm
- [ ] `packages/ui/src/lib/ecosystem.ts`, mục `hop-nhat-hinh-tron`: bỏ dòng `soon: 'android'` để trang /apps hiện là đã có trên Android.
- [ ] Thêm 1.0.0 (02/01/2027) vào nhật ký nếu trang có mục này.

## Ghi chú phát hành
Bản đầu tiên: thả và ghép vật phẩm tròn từ Giọt Sương tới Đỉnh Núi Cấm, chơi hoàn toàn ngoại tuyến. Bản 1.0.1 (va chạm chân thực hơn) đang chuẩn bị, không cần chờ.

## Bài học rút ra
Ngay sau khi triển khai, tệp APK mới trên Cloudflare Pages có thể treo khoảng 30 phút ở điểm SIN dù CI tải được; bước nâng bản kê khi đó trả 409 `download_unverified`. Chờ rồi chạy lại là được, không phải sửa cấu hình.
