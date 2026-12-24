---
paths:
  - "services/auth-service/**"
  - "packages/auth/**"
  - "packages/identity-token/**"
  - "packages/types/**"
  - "apps/id/**"
  - "apps/console/**"
  - "apps/frontend-main/lib/identity.ts"
  - "apps/frontend-main/lib/services.ts"
  - "apps/frontend-main/pages/api/**"
  - "services/content-service/src/**"
---

# Đăng nhập, danh tính, vai trò

- **`REQUIRE_ROLE_ENFORCEMENT` ĐÃ BỊ GỠ. Đừng đặt lại.** Nó từng gác một nhánh
  đọc vai trò từ claim của nhà cung cấp danh tính ngoài thời trước - nhánh chưa
  bao giờ chạy ở production vì bên đó không phát claim vai trò nào. Cờ mặc định tắt nên 4 route trông như được bảo vệ mà
  mở toang; bật lên thì chúng 403 vĩnh viễn (một trong bốn là `GET /api/posts`,
  đường đọc blog công khai). `.env.production.example` từng khuyến nghị đúng giá
  trị nguy hiểm đó.
  Phân quyền nay chỉ có MỘT nguồn: cột `User.role` trong DB, qua `@tsumind/auth`.
  Claim `role` trong khẳng định danh tính CHỈ ĐỂ THAM KHẢO và không nâng được
  quyền - có test canh. Đừng dựng lại hệ thứ hai chạy song song.
- **`INTERNAL_IDENTITY_SECRET` phải GIỐNG NHAU ở Cloudflare Workers và Render.**
  BFF ký khẳng định danh tính bằng nó, service kiểm bằng nó. Lệch nhau ⇒ mọi
  đường ghi đã xác thực trả 401, và triệu chứng là "đăng nhập rồi mà vẫn 401" -
  đúng lỗi mà cơ chế này ra đời để chấm dứt. Thiếu hẳn ⇒ service trả 503 kèm log
  nói rõ lý do, cố ý ồn ào.
- **`TOTP_ENCRYPTION_KEY` đổi = MỌI thiết bị 2FA đang dùng hỏng.** Bí mật TOTP
  không băm được (kiểm mã cần chính giá trị đó) nên nó được mã hoá bằng khoá
  này. Sao lưu cùng chỗ với `RELEASE_SIGNING_KEY`.
- **auth-service là service DUY NHẤT đọc `User.passwordHash`.** Nó tách riêng vì
  `frontend-main` chạy trên Cloudflare Workers - không có kết nối Postgres, không
  nạp được native module, nên Argon2id KHÔNG THỂ chạy ở tầng biên. Đừng "tối ưu"
  bằng cách đưa việc kiểm mật khẩu lên đó.
- **Xác thực nằm ở MỘT chỗ: `packages/auth`.** Ba bản `authMiddleware.js` gần
  trùng nhau đã bị gộp; ba bản tra-cứu-người-dùng (`resolveUser`, `actingUser`,
  `currentUser`) cũng vậy - và hai bản cục bộ chính là hai nơi phép so sánh
  `sessionVersion` bị bỏ sót, nên thu hồi phiên không có tác dụng ở đó. Đừng
  dựng lại bản cục bộ trong service.
- **Thang vai trò: `GUEST<MEMBER<VIP<AUTHOR<MODERATOR<ADMIN<OWNER`** (rank ở
  `packages/types`). AUTHOR = tài khoản đăng bài (đặc quyền tối thiểu). `VIP`
  là vé vào Con dấu đã gỡ: còn trong enum (Postgres không `DROP VALUE`) nhưng
  KHÔNG cấp được nữa. **OWNER là trần,
  chỉ tài khoản `tsumind` giữ (tên cũ `tsudev` bị chặn vĩnh viễn), và CẤP DUY NHẤT bằng seed/DB - không endpoint nào
  cấp được.** Đổi thang này nhớ chạy `db:generate` (enum Prisma) và thêm migration.
- **MỘT đường nâng vai trò bằng dữ liệu: trang quản lý tài khoản**
  (`/api/identity/useradmin/*`, gác `requireOwner`) - chỉ OWNER, cấp tối đa
  ADMIN. `ASSIGNABLE_ROLES` = MEMBER · AUTHOR · MODERATOR · ADMIN: CỐ Ý bỏ
  OWNER/GUEST (để dữ liệu nói được bậc cao nhất là ai ghi bảng role cũng tự cấp
  OWNER) và VIP. Bề mặt này khớp BỐN chỗ trong một commit: route auth-service +
  `ASSIGNABLE_ROLES`, `CONSOLE_ACCOUNT_ALLOWED` của proxy `apps/console/pages/api/account/[...path].ts`,
  `test/useradmin.test.ts`, và `apps/console/pages/accounts.tsx`. (Mã mời → VIP đã gỡ
  cùng Con dấu.) `TrustAuditLog` GIỮ dù mang tên Con dấu: nó là nhật ký useradmin.
- **`token.role` của next-auth CHỈ được ghi ở lần đăng nhập ĐẦU TIÊN.** Mọi thứ
  đổi `User.role` giữa chừng (OWNER đổi ở trang tài khoản của `console.`, sửa tay trong DB) sẽ đúng ở tầng service
  mà SAI ở phiên trình duyệt cho tới lần đăng nhập sau - giao diện lọc theo
  `session.role` vì thế hiện vai trò cũ, và triệu chứng là "làm xong mà không
  thấy gì đổi". Đường sửa đã có: `POST /api/identity/session-state` + nhánh
  `trigger === 'update'` ở callback `jwt`, đọc lại vai trò TỪ DB. Client gọi
  `update()` của `useSession`. **Đừng lấy vai trò từ tham số truyền vào
  `update()`** - đó là dữ liệu người dùng.
