# Hướng dẫn dựng kênh ủng hộ quốc tế (chủ dự án làm, agent nhắc từ 15/12/2026)

> Phase ECO-d trong [`docs/PLAN.md`](PLAN.md). Chủ dự án hẹn làm **sau 14/12/2026**. Từ 15/12, phiên đầu tiên của repo này nhắc chủ
> dự án (dòng `⏰ KUH` trong bảng "Chờ chủ dự án" của `logs/STATE.md`) và đi cùng từng bước dưới đây. Agent KHÔNG đăng ký hộ, KHÔNG
> nhận mật khẩu/mã xác thực/số tài khoản qua chat; chỉ nhận **URL công khai** của từng kênh.

## 0. Nguyên tắc

- Website chỉ hiện mã QR và liên kết ra ngoài - **không xử lý tiền**. Danh sách kênh công bố DUY NHẤT ở `tsumind.com/ung-ho`; URL ghim
  trong mã (đổi kênh = một PR). Kênh nào chưa có thì trang tự ẩn.
- Mỗi tài khoản nhận tiền: một email riêng, mật khẩu riêng (trình quản lý mật khẩu), **bật xác thực hai bước** trước khi công bố URL.
- Không dùng chữ "phi lợi nhuận" (tư cách pháp lý - PRODUCT_POLICY 3.7.4); dùng "miễn phí, mã nguồn mở, không quảng cáo".
- Thu nhập từ nước ngoài có thể phải khai thuế thu nhập cá nhân - số tiền đáng kể thì hỏi cơ quan thuế/kế toán.

## 1. Trong nước - VietQR (đã có, không cần đăng ký thêm)

- MoMo, ZaloPay và mọi app ngân hàng quét được VietQR để chuyển vào tài khoản ngân hàng. Việc cần làm: mở ZaloPay quét thử mã trên
  `tsumind.com/ung-ho` một lần (chưa có nguồn chính thức xác nhận ZaloPay), báo kết quả cho agent.
- KHÔNG đăng mã "Nhận tiền" riêng của MoMo/ZaloPay: thường lộ số điện thoại + họ tên đầy đủ, thêm một kênh cho kẻ xấu làm giả.

## 2. GitHub Sponsors (kênh quốc tế chính, ~30 phút + chờ duyệt)

1. Đăng nhập GitHub bằng **tài khoản cá nhân của chủ dự án** (`nguyentrangtinhsu`), không dùng tài khoản agent.
2. Vào `https://github.com/sponsors` → **Get started / Join the waitlist** → chọn tài khoản cá nhân.
3. Hồ sơ: giới thiệu ngắn (lấy từ `docs/ho-so-tac-gia.md`), liên kết `https://tsumind.com`; tạo 2-3 mức hằng tháng + cho phép ủng hộ một lần.
4. Thanh toán: tài khoản ngân hàng **đứng tên chủ dự án**; khai mẫu thuế cho người ngoài Mỹ (W-8BEN) theo hướng dẫn trên màn hình. Đọc kỹ
   phần nhận tiền về Việt Nam (Việt Nam trong danh sách khu vực từ 10/2023; đường chuyển tiền chưa xác nhận được trước).
5. Bật xác thực hai bước GitHub (nếu chưa).
6. Được duyệt ⇒ gửi agent URL `https://github.com/sponsors/<tên>`.

## 3. PayPal.me (~20 phút)

1. Mở tài khoản PayPal **cá nhân, quốc gia Việt Nam** tại `paypal.com/vn`; xác minh danh tính.
2. Liên kết ngân hàng Việt Nam hoặc thẻ Visa ghi nợ để rút tiền; xem biểu phí chính thức (bên thứ ba ước ~4% phí giao dịch + 3-4% chênh tỷ
   giá + ~60.000 ₫/lần rút).
3. Bật xác thực hai bước.
4. Tạo link tại `paypal.me` ⇒ gửi agent URL `https://paypal.me/<tên>`.

## 4. Ko-fi (tuỳ chọn, cần PayPal ở bước 3)

1. Đăng ký `https://ko-fi.com`, đặt tên trang, ảnh (dùng avatar hồ sơ), mô tả ngắn.
2. **Settings → Payments → Connect PayPal** (Stripe cho cá nhân ở Việt Nam chưa xác nhận được - đi qua PayPal).
3. Bật xác thực hai bước ⇒ gửi agent URL `https://ko-fi.com/<tên>`.

Đủ GitHub Sponsors + PayPal.me là đủ; Ko-fi chỉ thêm giao diện quen thuộc với người nước ngoài.

## 5. Agent làm sau khi nhận URL

- Kiểm từng URL mở được, đúng tên chủ dự án (không nhận URL rút gọn/chuyển hướng).
- Ghim vào cấu hình kênh của `/ung-ho` + modal "Ủng hộ tính năng mới" (ECO-d), PR làn C (kênh ủng hộ ⇒ cổng bản quyền, rà opus).
- Đánh dấu dòng `⏰ KUH` trong STATE là xong; ghi URL đã công bố vào mục Kết quả của phiếu `20261125-ECO1`.

## Nguồn (tra 10/12/2026)

- GitHub Sponsors - khu vực: <https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors>,
  <https://github.blog/changelog/2023-10-03-github-sponsors-is-now-available-in-35-new-regions>
- Ko-fi - Stripe theo quốc gia: <https://help.ko-fi.com/hc/en-us/articles/360009265834-Can-I-use-Stripe-in-my-country>
- PayPal - quốc gia và tính năng: <https://developer.paypal.com/docs/payouts/standard/reference/country-feature/>
- MoMo quét VietQR: <https://www.momo.vn/tin-tuc/thong-bao/momo-quet-duoc-moi-vietqr-qr-ngan-hang-thanh-toan-8241>
