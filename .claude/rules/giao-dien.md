---
paths:
  - "packages/ui/**"
  - "packages/brand/**"
  - "tokens/**"
  - "apps/**/*.tsx"
  - "apps/**/*.css"
  - "apps/frontend-main/proxy.ts"
  - "docs/design-system.md"
---

# Giao diện: token, màu, Tailwind, Storybook

- **Token giao diện: sửa `tokens/extensions.tsumind-web.json`, KHÔNG sửa
  `packages/ui/src/tokens.css`.** File CSS đó là ARTIFACT sinh ra bởi
  `npm run tokens:sync` từ HAI nguồn: bảng dùng chung
  `.standards/tokens/design-tokens.json` (chỉ-đọc, **bất khả xâm phạm**) ghép với
  khối riêng của web. Sửa tay artifact thì thay đổi sống ở local rồi biến mất ở
  lần sinh kế tiếp, im lặng; `npm run tokens:check` canh trong CI.
  ⚠️ **Repo này KHÔNG còn bản sao cục bộ của bảng dùng chung** (`tokens/design-tokens.json`
  và `tokens/tokens.css` đã xoá 26/08/2026, QU-STD-1). **Đừng dựng lại.** Bản sao
  đó ở lại v1.0.0 trong khi bộ quy ước đi tới v2.0.0 và **không cổng nào bắt
  được**, vì mỗi cổng chỉ đối chiếu bản sao với chính nó. Giá đã trả: bản chuẩn
  đổi tên `line-height.long-text` thành `long`, app viết `var(--lh-long)`, biến đó
  không tồn tại trong artifact ⇒ thân bài Markdown của blog và tài liệu chạy sai
  chiều cao dòng suốt nhiều tháng mà không gì đỏ lên. Cần token dùng chung khác đi
  thì mở đề xuất ở repo `tsumind-standards` theo `.standards/docs/SYNC.md`.
- **Giao diện: đen tuyền + XANH LOGO (16/11/2026, thay tím), bố cục kiểu supabase.com; CHỈ Sáng · Tối · Hệ thống** (chủ dự án chốt
  10/11/2026 cho TOÀN hệ sinh thái - chế độ Ấm đã BỎ, đừng dựng lại; `warm` cũ trong localStorage đọc thành
  `light`). `data-theme` trên `<html>` chỉ là `dark` (mặc định, `:root` trần, nền `#0A0A0A` - KHÔNG `#000`) hoặc
  `light`. Bộ chọn 3 nút nằm ở CHÂN TRANG cạnh `© TsuMIND` (`ThemeToggle.tsx`), không ở header. Đổi script chống
  nháy ở `_document.tsx` ⇒ cập nhật `THEME_SCRIPT_HASH` trong `proxy.ts` (`test/csp.test.ts` bắt). Bảng màu
  KHÔNG treo vào `prefers-color-scheme`; "Hệ thống" được giải trong JavaScript trước khi vẽ, có test canh.
  Chữ trên nút xanh ở chế độ Tối là MỰC ĐEN (xanh lơ logo không đạt AA dưới chữ trắng) - đừng đổi thành trắng.
  Font mono là Chivo Mono (số 0 trơn - chủ dự án yêu cầu); đừng quay về JetBrains Mono (số 0 có chấm).
  Một nền liền mạch: không dải nền khác màu giữa các khối. Icon trong nút nền đặc ăn màu chữ của nút
  (`.tsu-icon` ở `globals.css`). Danh bạ app hệ sinh thái (website riêng, winget, `icon`):
  `packages/ui/src/lib/ecosystem.ts` → `/apps`. Đừng cắm cứng mã hex: `--on-primary`/`--on-status` đảo theo
  chế độ. Mọi cặp màu ở CẢ HAI chế độ bị `packages/ui/test/contrast.test.ts` canh ở ngưỡng WCAG AA.
- Bản đồ tên token ↔ class Tailwind, và hai chỗ bảng màu chuẩn không đạt WCAG:
  `docs/design-system.md`.
- **Storybook 10 + Vite 8 trong `packages/ui`** (React 19 như app). **Storybook
  vẫn không nằm trong CI**, nên cấu hình hỏng không làm gì đỏ lên - cách kiểm: `npm --workspace packages/ui run storybook` rồi ĐẾM story vẽ
  ra được, đừng đọc "lệnh chạy xong" thành "chạy được" (`docs/design-system.md`
  §Storybook ghi bốn tầng hỏng im lặng đã gặp).
- **Tailwind 4: dòng `@layer theme, base, components, utilities;` ở đầu
  `styles/globals.css` là chốt** - bỏ hoặc đặt sau `@import tokens.css` thì mọi
  `rounded-*`/`shadow-*` mất giá trị (biến `@theme` cùng tên token tự tham chiếu),
  không lỗi nào báo. Cấu hình token ↔ class nay ở khối `@theme`, không còn
  `tailwind.config.js`.
