# ADR-0010: Đường mạng của website chính tsumind.com

- **Ngày**: 24/12/2026
- **Trạng thái**: **ĐÃ CHẤP NHẬN** (chủ dự án duyệt 24/12/2026)
- **Liên quan**: phiếu `20261202-NB1R`, ADR-0008 của bộ quy ước (dữ liệu ở thiết bị), phiếu `XD-0094` gửi `tsumind-standards`

## Bối cảnh

ADR-0008 của bộ quy ước đóng danh sách đường mạng của sản phẩm (E1-E5) và đòi mỗi repo khai `network-egress.json`. Repo này không
phải sản phẩm cài trên máy: nó là website chính có máy chủ, tài khoản tuỳ chọn và trạm điều hành. Cổng `check-network-egress.sh` hiện có
ba loại (`app`, `library`, `event-web`), không loại nào khai đúng được:

- `app` + `exceptions`: chỉ nhận `HEAD`/`GET`, còn gửi thư, báo động và kiểm Turnstile đều là `POST`. Khuôn E5 còn đòi đích do người dùng nhập
  và tắt mặc định. Khai vào đó là khai sai.
- `event-web` + `server_egress`: đúng hình dạng nhưng chỉ dành cho web sự kiện riêng tư đã duyệt ở ADR-0028.

Có `network-egress.json` mà cổng trượt thì `check-standards.sh` mục 5f chuyển từ LƯU Ý sang TRƯỢT và chặn mọi PR. Vì vậy chưa tạo tệp.

## Kiểm kê (24/12/2026)

Nguồn: chạy cổng với tệp khai tạm chỉ có `tsumind.com` (56 vị trí), đọc mã gọi mạng, CSP của ba app và HTML production.

### Trình duyệt người dùng gọi ra ngoài

| Đích                                           | Ở đâu                                                     | Khi nào                                                | Dữ liệu đi kèm           |
| ---------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------ | ------------------------ |
| `challenges.cloudflare.com`                    | `id.` đăng nhập, quên mật khẩu; báo cáo nội dung; hợp tác | mở biểu mẫu                                            | IP, đặc điểm trình duyệt |
| `www.youtube-nocookie.com`, `player.vimeo.com` | khung nhúng trong Markdown (`lib/md.ts`)                  | nội dung có video (24/12: chưa thấy ở trang nào đã đo) | IP                       |
| Ảnh `https:` bất kỳ (`img-src`)                | ảnh trong Markdown của dự án, ứng dụng, nhật ký           | nội dung có ảnh đặt ngoài hệ                           | IP                       |
| Trang đăng nhập Google, GitHub                 | chuyển hướng OAuth                                        | người dùng tự bấm                                      | theo nhà cung cấp        |
| `<account>.r2.cloudflarestorage.com`           | tải tệp cài đặt; `console.` tải lên                       | người dùng tự bấm                                      | IP                       |

Mọi `fetch` khác của trình duyệt đều cùng origin, qua route proxy.

### Máy chủ gọi ra ngoài

| Đích                                         | Mục đích                                                   | Dữ liệu cá nhân gửi đi                    |
| -------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------- |
| Neon (PostgreSQL), Cloudflare R2             | lưu trữ chính                                              | toàn bộ dữ liệu tài khoản                 |
| `api.resend.com`                             | thư xác minh, đặt lại mật khẩu, thư hợp tác                | email người nhận, nội dung thư            |
| `challenges.cloudflare.com`                  | kiểm mã Turnstile                                          | mã Turnstile, IP                          |
| Google, GitHub, `api.github.com/user/emails` | OAuth, lấy email đã xác minh                               | mã uỷ quyền, token tạm                    |
| `api.pwnedpasswords.com`                     | kiểm mật khẩu đã lộ                                        | 5 ký tự đầu của SHA-1, không gửi mật khẩu |
| `api.telegram.org`                           | báo động cho chủ dự án                                     | nội dung lỗi, đã che dữ liệu cá nhân      |
| `api.cloudflare.com`                         | bí danh thư nội bộ                                         | địa chỉ thư nội bộ                        |
| `www.virustotal.com`                         | quét bản phát hành                                         | không (chỉ SHA-256 của tệp)               |
| `api.github.com/repos/...`                   | đọc bản thử nghiệm                                         | không                                     |
| `token.actions.githubusercontent.com`        | khoá công khai để kiểm token nâng bản kê (thêm 27/12/2026) | không                                     |
| `console.neon.tech`                          | cổng hạn mức của `canh-site-cron`                          | không                                     |

### Không phải đường mạng của website đang chạy

- Công cụ dựng và script (`scripts/`, `packages/brand/build-*`, Storybook): chạy ở máy dev hoặc CI.
- Liên kết trong danh bạ `packages/ui/src/lib/ecosystem.ts`: người dùng tự bấm.

### Đã xác nhận không có

SDK theo dõi, telemetry, báo lỗi của trình duyệt, phông tải từ CDN, cấu hình từ xa. Năm trang production không nạp Cloudflare Web Analytics.

## Quyết định

1. Website chính được dùng đúng các đích ở hai bảng trên. Thêm đích mới thì sửa ADR này trước.
2. **CSP của `tsumind.com` siết lại** (làm cùng ADR này): bỏ `static.cloudflareinsights.com` khỏi `script-src`; `connect-src` từ `https:` trần còn
   `'self'` và Turnstile. `test/csp.test.ts` canh.
3. Khung nhúng video và ảnh ngoài hệ giữ lại, vì là chức năng của ADR-0003 (định dạng nội dung).
4. `network-egress.json` khai loại `hub-web` (ADR-0054 của bộ quy ước, `v13.149.0`, phiếu `XD-0094`). Đích mới phải có dòng ở bảng duyệt của
   ADR-0054 trước. Không khai mượn loại khác để qua cổng.
5. Báo động gửi Telegram và thư đi qua `packages/observability/redact.js` (che email, IP, mã phiên, token, số điện thoại, tham số truy vấn);
   `apps/frontend-main/test/alertRedaction.test.ts` canh cả hai nơi gửi. Không dùng Sentry: phần khởi tạo cũ chưa từng chạy, đã gỡ.

## Phương án đã loại

- Khai `exceptions` với `GET` cho các đích `POST`: qua cổng nhưng khai sai sự thật.
- Đưa cả `apps/`, `services/` vào `scan_exclude`: cổng xanh mà không kiểm gì.
- Đứng tên `event-web`: bảng ADR-0028 chỉ dành cho web sự kiện.

## Hệ quả

- (+) Script bị chèn vào trang không gửi được dữ liệu tới máy chủ lạ bằng `fetch`. `img-src https:` vẫn là đường rò còn lại.
- (-) Muốn bật Cloudflare Web Analytics sau này phải sửa ADR và CSP.
- (+) Đích máy chủ mới trong mã làm cổng đỏ. Đích lấy từ biến môi trường (Neon, webhook thư) cổng không thấy, người rà phải xem.
