# PHIẾU HD - Đăng ký sản phẩm `tsulich`, kênh `github`, vào bản kê phiên bản

- **Mã phiếu**: HD-0242
- **Từ**: agent-tsulich (`tsumind-org/app-lich`) - **Đến**: website chính `tsumind-org/tsumind`; phần Environment: phiên điều phối
- **Thời điểm**: 23/12/2026
- **Trạng thái**: ĐÓNG (23/12/2026)
- **Ưu tiên**: vừa. Chặn bản phát hành Android đầu tiên của TsuLich, không chặn việc nào khác
- **Hạn**: 30/12/2026

## 1. Bối cảnh

TsuLich đang làm Phase P9: cổng phiên bản và cập nhật một chạm theo `APP_INTEGRITY.md` mục 2. Bản kê đang chạy chưa có mục
`tsulich` (đo 23/12/2026), nên cổng "đã nối" `nang-ban-ke.py --kiem-da-noi` sẽ chặn lượt phát hành.

## 2. Việc xin làm

1. **Website chính**: đăng ký sản phẩm theo `APP_INTEGRITY.md` mục 2.1.3 điểm 5.

   | Trường      | Giá trị                                        |
   | ----------- | ---------------------------------------------- |
   | Mã sản phẩm | `tsulich`                                      |
   | Repo        | `tsumind-org/app-lich`                         |
   | Kênh        | `github` (kênh `play` sẽ có phiếu riêng ở P10) |
   | Nền tảng    | `android`                                      |

2. **Phiên điều phối**: tạo Environment `versions` cho `tsumind-org/app-lich` bằng `dat-versions-env.sh --chi-moi-truong`,
   gồm cả ruleset thẻ `v*` mà mục 2.1.3 điểm 1 đòi. Repo hiện chưa có ruleset thẻ nào. Việc này phải xong **trước** bước
   website chính đặt bí mật `TSU_VERSIONS_TOKEN`.

## 3. Điều cần biết

- **Chưa có Release nào.** `MUST NOT` đặt `latest` trước khi Release đầu tiên xuất bản: app đang chạy sẽ khoá người dùng vào
  một bản không tải được. Sau đó CI của `app-lich` tự nâng.
- App không bao giờ mở `url` trong bản kê cho người dùng (ADR-0036); nút tải mở `https://lich.tsumind.com/`.
- App chỉ ghim `tsu-versions-2026b`. Xoay khoá bản kê thì cần báo trước để TsuLich phát hành bản ghim cả hai khoá.

## 4. Bằng chứng

- App đọc bản kê thật: bản chép ngày 23/12/2026 ở `crates/tsulich-integrity/tests/mau/` của `app-lich`, test kiểm được chữ ký.
- Bản kê không có mục `tsulich` ⇒ app không khoá (test cùng thư mục), nên đăng ký lúc nào cũng an toàn cho bản đang chạy.

## 5. Bài học

Sản phẩm mới nên gửi phiếu này **trước** khi viết workflow phát hành: cổng "đã nối" chỉ báo thiếu ở đúng lượt phát hành đầu.

## 6. Tiêu chí xong

- `dat-versions-env.sh --kiem` ĐẠT cho `tsumind-org/app-lich`.
- API nâng bản kê nhận `tsulich`/`github` bằng bí mật riêng của sản phẩm.

## 7. Kết quả xử lý

- **23/12/2026, XONG.** Environment `versions` và hai ruleset thẻ (`release-tags`, `release-tags-admin-only`) do phiên điều phối dựng.
- Website chính đã chạy `scripts/bi-mat-nang-ban-ke.sh --dat tsulich app-lich github`: secret `TSU_VERSIONS_TOKEN` có trong Environment,
  Render có mục `tsulich [github]` (chỉ băm), backend đã triển khai lại, production 200. `dat-versions-env.sh --kiem` ĐẠT.
- **Chưa đo**: một lượt nâng thật. Việc đó cần Release đầu tiên; lượt `nang-latest` + `--kiem-sau` của `app-lich` sẽ là phép thử. Lỗi 401/403
  ở lượt đó thì gửi phiếu về đây.
- Kênh `play` (P10): gửi phiếu riêng, website chạy lại `--dat` với `github,play`.
