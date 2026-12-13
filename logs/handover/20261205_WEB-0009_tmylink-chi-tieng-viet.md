# PHIẾU WEBSITE CHÍNH - Tsu Tmy LINK: gỡ bản tiếng Anh (chỉ tiếng Việt)

- **Mã phiếu**: WEB-0009
- **Từ**: `TsuTmyLINK/tsutmylink` (phiên `agent-tsutmylink`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 05/12/2026
- **Trạng thái**: ĐÃ XONG (13/12/2026)
- **Sự kiện**: đổi thông tin (URL - ADR-0021 bộ quy ước, phiếu HD-0018.tsutmylink)

## 1. Thông tin sản phẩm

| Trường            | Giá trị                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị      | Tsu Tmy LINK (không đổi)                                                                                                    |
| Website sản phẩm  | `https://tmylink.tsumind.com` - chỉ tiếng Việt, không `hreflang`                                                            |
| URL đã gỡ         | `/en/`, `/en/download/`, `/en/privacy/`, `/en/terms/` ⇒ 301 về `/`, `/tai-ve/`, `/privacy/`, `/terms/` (`/en/*` khác ⇒ `/`) |
| Tagline, ảnh, màu | không đổi                                                                                                                   |

## 2. Nền tảng và tải về

Không đổi (Windows `v26.12.0401` đã công bố; Android sắp có; Linux/macOS/iOS tạm dừng).

## 3. Việc cần làm trên `tsumind.com`

- [x] Nếu thẻ `/apps` hoặc trang nào của website chính trỏ tới `tmylink.tsumind.com/en/...` ⇒ đổi sang URL tiếng Việt tương ứng
      (chuyển hướng 301 vẫn chạy, nhưng tránh một bước nhảy). Không trỏ ⇒ đóng phiếu.
- Hiệu lực: sau khi PR `refactor(i18n)` của tsutmylink gộp và workflow Website deploy xong.

## 4. Bài học rút ra

Gỡ ngôn ngữ trên website tĩnh: giữ lại đường dẫn cũ bằng `_redirects` 301 và cho cổng `check-dist` khẳng định dòng `/en/* / 301`
có trong `dist/` - không thì xoá trang là gãy liên kết ngoài im lặng.

## 5. Kết quả

- **Đã làm** (05/12/2026): đối chiếu `packages/ui/src/lib/ecosystem.ts` - mục Tsu Tmy LINK chỉ trỏ `https://tmylink.tsumind.com`
  (không có đường `/en/*`, không khai ngôn ngữ) ⇒ không cần sửa danh bạ `/apps`. Đo lại 301 `/en/*` sau khi TsuTmyLINK/tsutmylink#31 gộp.
- **Đo lại** (13/12/2026): `https://tmylink.tsumind.com/en/` trả 301 về `https://tmylink.tsumind.com/`; danh bạ không trỏ `/en/*` ⇒ đóng.
