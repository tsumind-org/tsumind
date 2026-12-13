# ADR-0008: Origin tài khoản (`id.tsumind.com`) và hồ sơ công khai (`tsumind.com`)

- **Ngày**: 12/12/2026 (phiên sau `/clear`, Phase TEAM mục 1)
- **Trạng thái**: **ĐÃ CHẤP NHẬN** (chủ dự án uỷ quyền 12/12/2026: agent tự chọn phương án chuyên nghiệp, hiện đại, tối ưu
  bảo mật và an toàn dữ liệu - "giữ `id.tsumind.com/settings/account` hay chỉ `tsumind.com/settings/account`")
- **Liên quan**: ADR-0005 (cổng `id.`), ADR-0006 (issuer theo host, passkey `tsumind.com`), Phase LO1, Phase TEAM
  (khác ADR-0008 của bộ quy ước `.standards/`)

## Bối cảnh

Người dùng bấm Hồ sơ/Bảo mật ở `tsumind.com` và thấy URL đổi sang `id.tsumind.com`; họ coi đó là lỗi. Đo 12/12/2026:
`tsumind.com/settings/{profile,security}` trả 308 sang `id.tsumind.com/...` rồi 200 (đúng thiết kế CP4, ADR-0005), không có
vòng lặp hay trang hỏng; `/settings` ở `tsumind.com` là 404. Header/footer của cổng đã có URL tuyệt đối về site chính (LO1).

Site chính phục vụ blog/tài liệu có nội dung do tác giả viết (Markdown). Một lỗi XSS ở đó chạy cùng origin với bất cứ thứ
gì cùng host.

## Các phương án

| Phương án                                       | Ưu                                                                                   | Nhược                                                                                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Gộp mọi trang `/settings/*` về `tsumind.com` | URL gọn, một host                                                                    | Xoá ranh giới origin: XSS ở blog gọi được API đổi mật khẩu/2FA/passkey/xoá tài khoản cùng origin; phá ADR-0005; cookie `__Host-` của cổng không dùng được                      |
| B. Giữ nguyên tất cả ở `id.`                    | Giữ ranh giới                                                                        | Hồ sơ công khai (không nhạy cảm, gắn với trang `/people/<tên>` ở site chính) bị tách khỏi nơi nó hiển thị; trải nghiệm "bị đẩy sang trang lạ" cho cả việc chỉnh tên/giới thiệu |
| C. **Tách theo mức nhạy cảm**                   | Giữ ranh giới cho mọi thao tác xác thực; hồ sơ công khai ở cùng chỗ với nơi hiển thị | Hai host, cần bảng phân loại rõ                                                                                                                                                |

## Quyết định (phương án C)

1. **`id.tsumind.com` là origin DUY NHẤT** cho mọi thao tác xác thực/nhạy cảm: `/login`, `/signup`, khôi phục, và
   `/settings/{account,security,sessions,privacy,activity,connected}` (email, mật khẩu, TOTP, passkey, phiên, xoá/vô hiệu hoá
   tài khoản, ứng dụng kết nối). Không gộp về `tsumind.com` (loại phương án A): ranh giới origin là lớp phòng thủ thật
   trước XSS của nội dung; passkey `rpID = tsumind.com` vẫn dùng được ở cả hai host nên không mất gì về tiện lợi.
2. **`tsumind.com` là origin của hồ sơ CÔNG KHAI**: `/team`, `/people/<tên>` (đọc, ISR), và `/settings/profile` (tên hiển thị,
   giới thiệu, liên kết, công tắc "Hiện hồ sơ công khai") cùng `/settings/appearance`. Trang chỉnh hồ sơ ghi qua BFF
   `/api/account/*` với phiên hiện có; KHÔNG chứa thao tác đổi thông tin xác thực. `id.tsumind.com/settings/profile` cũ
   chuyển 308 về `tsumind.com/settings/profile` (giữ vô thời hạn).
3. **Chuyển hướng sang `id.` là có chủ đích và phải liền mạch**: liên kết trong header/footer/menu di động trỏ THẲNG
   `id.tsumind.com/...` (không qua 308 của URL cũ); các trang `id.` mang header/footer chung có đường về `tsumind.com`
   (đã làm ở LO1); trang `id.` ghi rõ "Tài khoản TsuMIND" để người dùng không hiểu là trang lạ. Mục Hồ sơ/Bảo mật trong
   menu người dùng hiển thị đúng đích, không giả vờ là trang cùng host.
4. **Hồ sơ công khai** (Phase TEAM): opt-in (mặc định tắt), chỉ AUTHOR+ hoặc người có đóng góp GitHub vào repo hệ sinh thái;
   hồ sơ tắt/không đủ điều kiện ⇒ 404 (không lộ sự tồn tại tài khoản); `noindex` khi chưa có nội dung; liên kết GitHub chỉ
   tính khi xác minh qua OAuth (không tự khai). Sửa LG-02 và mục "Không làm" của TDD v2 (bỏ loại trừ trang hồ sơ công khai;
   đường là `/people/<tên>`, không phải `/authors/<tên>`).
   **Bổ sung 13/12/2026 (nhánh người đóng góp GitHub)**: "người có đóng góp GitHub" = liên kết GitHub đã xác minh qua OAuth
   có **ID số** (`OAuthAccount.providerAccountId`) nằm trong bản chụp `packages/auth/src/eco-contributors.json` do
   `scripts/eco-contributors.js` sinh (chỉ repo PUBLIC, đã lọc bot/chủ dự án/tài khoản tự động; workflow hằng tuần mở PR
   để người duyệt đối chiếu). KHÔNG BAO GIỜ đối chiếu theo login: GitHub cho đổi tên và tên cũ ai cũng chiếm lại được.
   Một hàm `profileEligible` (`@tsumind/auth`) cho cả đường ghi (auth-service) và đường đọc (content-service, cùng điều
   kiện trong truy vấn); rời danh sách ⇒ hồ sơ tự 404. App fork: người đóng góp repo gốc được tính (cùng quy tắc đếm BQ1)
   nhưng trang hồ sơ ghi rõ "qua dự án gốc <owner/tên>" để không nói quá. ID GitHub không trả ra ngoài API.

## Hệ quả

- Không đổi bề mặt bảo mật hiện có (không nới quyền, không gộp origin); thêm một đường ghi nhỏ ở `tsumind.com` chỉ cho
  trường công khai, qua xác thực + kiểm vai trò ở service (fail closed), có giới hạn độ dài và làm sạch đầu vào.
- Việc cần làm (Phase TEAM): migration `profilePublic` + trường giới thiệu/liên kết (Neon TRƯỚC khi gộp), route `/team`,
  `/people/[username]`, `/settings/profile` ở frontend-main, 308 từ `id.`/settings/profile, test 404 hồ sơ tắt, E2E bật/tắt.
- Test canh: `idGatewaySplit.test.ts` phải được sửa theo bảng phân loại ở mục 1-2 trong cùng PR đầu tiên của Phase TEAM.
