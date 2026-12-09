# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: phát hành 26.12.1001

- **Mã phiếu**: WEB-0019
- **Từ**: `TsuTmyLINK/tsutmylink` (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 06:20 10/12/2026
- **Trạng thái**: HOÀN THÀNH
- **Sự kiện**: phát hành phiên bản

## 1. Thông tin sản phẩm (không đổi so với WEB-0012)

| Trường           | Giá trị                                                                             |
| ---------------- | ----------------------------------------------------------------------------------- |
| Tên hiển thị     | Tsu Tmy LINK                                                                        |
| Repo             | `TsuTmyLINK/tsutmylink`                                                             |
| Website sản phẩm | `https://tmylink.tsumind.com` - đã lên; trang Tải về cập nhật theo bản mới (PR #68) |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị | Phiên bản + ngày        | Kênh tải                                                                                                                                                                           |
| ----------------- | ------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Windows           | Có trên Windows     | 26.12.1001 - 10/12/2026 | `.exe`/`.zip` trên [Release](https://github.com/TsuTmyLINK/tsutmylink/releases/tag/v26.12.1001); `scoop install` (bucket còn 26.12.0401 - LO-0029); winget chờ moderator (#496348) |
| Android           | Có (APK ký riêng)   | 26.12.1001 - 10/12/2026 | APK arm64/universal trên Release; Google Play sau 25/12/2026                                                                                                                       |
| Linux, macOS, iOS | Tạm dừng phát triển | -                       | -                                                                                                                                                                                  |

## 3. Việc cần làm trên `tsumind.com`

- [ ] Cập nhật phiên bản Tsu Tmy LINK trên `/apps` (và nhật ký nếu có) thành 26.12.1001.
- [x] Bản kê `/.well-known/tsudev/versions.json` kênh `github` ĐÃ nâng 26.12.1001 bằng `kenh-phat-hanh.yml` (run 48427483034) - chỉ cần
      đối chiếu, không cần làm tay.

## 4. Ghi chú phát hành ngắn

Bản cài qua Scoop không còn bị khoá bắt cập nhật khi bucket chậm; giao diện chỉ tiếng Việt; kết nối mạng ưu tiên trao đổi khoá hậu lượng
tử; kho mã hoá lên SQLite3MC 2.7.1; đồng bộ thiết bị ghi theo lô trong một giao dịch.

## 5. Bài học rút ra khi làm website sản phẩm

- Không.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: 10/12/2026 - bản kê `https://tsumind.com/.well-known/tsudev/versions.json` kênh `github` của
  `tsutmylink`: `latest` 26.12.1001, `recent` [26.12.1001, 26.12.0803], `url` Release v26.12.1001 - khớp phiếu.
- **Đã cập nhật**: không cần sửa mã - thẻ `/apps` không in số phiên bản (chỉ nền tảng + liên kết Release/website sản phẩm); Windows +
  Android đã hiện từ WEB-0012. Dòng "Tạm dừng" của Linux/macOS/iOS sẽ bỏ khỏi danh bạ ở Phase ECO-g (phiếu XD-0046).
- **Ngày**: 10/12/2026
- **Trạng thái phiếu**: HOÀN THÀNH
