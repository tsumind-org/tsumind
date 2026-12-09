# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: phát hành phiên bản 26.12.0803 (Android có bản tải)

- **Mã phiếu**: WEB-0012
- **Từ**: tsutmylink (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 09/12/2026
- **Trạng thái**: ĐÓNG (09/12/2026)
- **Sự kiện**: phát hành phiên bản + đổi trạng thái nền tảng (Android `sap-co` ⇒ `co`)

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                           | Giá trị                                                                           |
| -------------------------------- | --------------------------------------------------------------------------------- |
| Tên hiển thị                     | Tsu Tmy LINK (không đổi)                                                          |
| Repo                             | `TsuTmyLINK/tsutmylink`                                                           |
| Website sản phẩm                 | `https://tmylink.tsumind.com` - đã lên; trang Tải về cập nhật ở PR tsutmylink #52 |
| Tagline, ảnh, màu, nhóm danh mục | không đổi                                                                         |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng          | Trạng thái hiển thị | Phiên bản + ngày          | Kênh tải                                                                                                                                               |
| ----------------- | ------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Windows           | Có                  | `26.12.0803` - 09/12/2026 | `tsutmylink_26.12.0803_windows-x64-setup.exe` (Release), `scoop install tsutmylink`; winget `tsumind.TmyLINK` CHƯA (winget-pkgs #496348 chờ moderator) |
| Android           | **Có** (mới)        | `26.12.0803` - 09/12/2026 | APK ký riêng trên GitHub Release: `tsutmylink_26.12.0803_android-arm64.apk`, `..._android-universal.apk`; Google Play sau 25/12/2026                   |
| Linux, macOS, iOS | Tạm dừng phát triển | -                         | -                                                                                                                                                      |

Release: https://github.com/TsuTmyLINK/tsutmylink/releases/tag/v26.12.0803 (Latest). Vân tay chứng thư APK (SHA-256):
`94da300156528beb933b6c1b9800ad14fe11146deef7b5a4c546630bf71bef3c`.

## 3. Việc cần làm trên `tsumind.com`

- [x] Thẻ Tsu Tmy LINK trên `/apps`: Android "Có" (hoặc theo cách hiển thị trạng thái của trang), phiên bản mới nhất `26.12.0803`.
- [x] Bản kê phiên bản chung (nếu website chính phục vụ `latest` cho tmylink): nâng `latest` kênh `github` lên `26.12.0803` - Release đã công bố và
      tải được (HTTP 200 đã kiểm 09/12), đúng PACKAGING.md 9 / APP_INTEGRITY 8.1.

## 4. Ghi chú phát hành ngắn

Bản Android đầu tiên (APK cho Android 8.0 trở lên, tự cập nhật bằng nút **Cập nhật ngay**). Windows: cập nhật một chạm, chỉ tiếng Việt,
ghim thêm khoá bản kê `tsu-versions-2026b` (HD-0029).

## 5. Bài học rút ra khi làm website sản phẩm

- Trang Tải về lấy kênh cài từ bản chụp `kenh-cai.generated.json` (không chép tay lệnh), nên trạng thái Android tự thành "Có" khi Release có APK.
- Hướng dẫn kiểm APK không nên in dòng mẫu đầu ra `apksigner` cố định: build-tools 37 đổi định dạng (`V3.0 Signer: ...`) - phiếu KN-0040.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: Release `v26.12.0803` (Latest) có 2 APK + bộ cài Windows; trang Tải về theo PR tsutmylink #52.
- **Đã cập nhật**: `packages/ui/src/lib/ecosystem.ts` - `platforms: ['windows', 'android']`, bỏ dòng "Android - Sắp có" (Linux, macOS, iOS
  giữ "Tạm dừng"); test `ecosystem.test.ts` theo. Thẻ `/apps` không hiển thị số phiên bản (nút tải trỏ trang Release `latest`), nên không
  có chỗ nào cần gõ `26.12.0803`. Bản kê phiên bản chung `/.well-known/tsudev/versions.json` (đo 09/12) CHƯA có sản phẩm `tsutmylink` -
  website chính không tự nâng: pipeline phát hành của tsutmylink tự gọi `POST /api/pipeline/versions/<sản phẩm>/<kênh>` bằng
  `VERSIONS_RAISE_TOKEN` (máy chủ đo URL Release trước khi nhận). Muốn app tự cập nhật qua bản kê chung thì thêm bước đó vào CI tsutmylink.
- **Ngày**: 09/12/2026 (lên `tsumind.com` ở lần deploy cùng phiên)
