# PHIẾU WEBSITE CHÍNH - Lotus Share: cập nhật

- **Mã phiếu**: WEB-0014
- **Từ**: `tsumind-org/lotus-share` (phiên lotus-share, Phase NN1c) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 15:58 09/12/2026
- **Trạng thái**: ĐÓNG (09/12/2026)
- **Sự kiện**: đổi trạng thái nền tảng (website sản phẩm đủ khối bắt buộc `PRODUCT_POLICY.md` 5.1)

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                     | Giá trị                                                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị               | Lotus Share                                                                                                            |
| Tên đầy đủ tiếng Việt      | Lotus Share - gửi tệp giữa các thiết bị trong mạng nội bộ                                                              |
| Câu mô tả ngắn (vi)        | Gửi tệp và tin nhắn giữa điện thoại, máy tính trong cùng mạng Wi-Fi, không cần Internet, mã hóa, giao diện tiếng Việt. |
| Repo                       | `tsumind-org/lotus-share`                                                                                              |
| Website sản phẩm           | `https://lotus.tsumind.com` - đã lên (deploy 09/12/2026 08:54 UTC, `check-hosts.sh lotus` ĐẠT)                         |
| Ảnh đại diện               | `https://lotus.tsumind.com/og-image.png` (1200×630) - đã có                                                            |
| Biểu tượng + màu bản sắc   | `tokens/products/lotus` (logo riêng Lotus Share)                                                                       |
| Nhóm danh mục trên `/apps` | mạng / chia sẻ tệp                                                                                                     |

## 2. Nền tảng và tải về (ADR-0009; Lotus Share là ngoại lệ làm Linux song song)

| Nền tảng | Trạng thái hiển thị                                 | Phiên bản + ngày        | Kênh tải                                                                                                                                       |
| -------- | --------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Windows  | Có trên Windows                                     | 26.11.1901 - 19/11/2026 | `.exe` (Release), `scoop install tsumind/lotus-share` (bucket `tsumind-org/scoop-bucket`); winget `tsudev.LotusShare` đang chờ Microsoft duyệt |
| Android  | Có (Android 7.0+)                                   | 26.11.1901 - 19/11/2026 | `.apk` ký khóa riêng (Release); Google Play chưa nộp                                                                                           |
| Linux    | Có                                                  | 26.11.1901 - 19/11/2026 | AppImage, `.tar.gz`, kho APT/RPM ký GPG                                                                                                        |
| macOS    | Tạm dừng phát triển (bản đã phát hành vẫn tải được) | 26.11.1901              | `.dmg` (Release), Homebrew cask                                                                                                                |
| iOS      | Tạm dừng phát triển                                 | -                       | -                                                                                                                                              |

## 3. Việc cần làm trên `tsumind.com`

- [x] Đối chiếu thẻ Lotus Share trên `/apps`: trạng thái nền tảng như bảng mục 2 (trước đây trang sản phẩm liệt kê cả macOS, iOS
      như đang hỗ trợ - nay macOS, iOS "Tạm dừng phát triển"); Android tối thiểu 7.0 (không phải 5.0).
- [x] Website sản phẩm nay có `/privacy/`, `/terms/` riêng (dẫn về chính sách chung `tsumind.com/privacy`, `/terms`) - không cần
      đổi gì ở website chính, chỉ biết để liên kết nếu `/apps` có ô pháp lý.

## 4. Ghi chú phát hành ngắn (nếu có phát hành)

Không phát hành bản mới; chỉ cập nhật website.

## 5. Bài học rút ra khi làm website sản phẩm

- Ảnh hero có hai bản Sáng/Tối: đừng đặt `loading="lazy"` cho bản không phải mặc định - ở chế độ Sáng nó thành phần tử LCP và
  chậm (di động 2,2-2,8 s → 1,4-2,0 s sau khi bỏ `lazy`; mỗi ảnh ~30 KB).
- Trang `/privacy` phải đối chiếu mã thật: rà độc lập bắt được "Android 5.0" (Flutter 3.47 `minSdk` = 24 ⇒ Android 7.0) và câu
  "qua HTTPS" tuyệt đối trong khi app có công tắc tắt mã hóa.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `lotus.tsumind.com` 200 (09/12/2026). Thẻ `/apps` ĐÃ đúng trạng thái nền tảng: Windows, Android,
  Linux có bản tải; macOS/iOS "Tạm dừng phát triển" tự suy từ `ADR0009_PAUSED` (Lotus Share là ngoại lệ Linux song song - test
  `ecosystem.test.ts` canh `pausedPlatforms = ['apple']`). `/apps` không hiển thị phiên bản Android tối thiểu nên không có chỗ ghi "5.0".
- **Đã cập nhật**: tagline thẻ `lotus` theo câu mô tả ngắn của phiếu (bỏ "giao diện tiếng Việt" vì mọi sản phẩm chỉ tiếng Việt - ADR-0021).
  `/privacy`, `/terms` riêng của sản phẩm: `/apps` không có ô pháp lý theo sản phẩm - không cần đổi.
- **Ngày**: 09/12/2026
