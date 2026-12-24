---
paths:
  - "services/**"
  - "packages/db/**"
  - "packages/auth/**"
  - "packages/identity-token/**"
  - "**/tsconfig*.json"
---

# Backend: service, backend-bundle, quy ước TypeScript của service

- **TypeScript ở khắp nơi.** Services là `.ts` biên dịch ra `dist/` CommonJS
  (KHÔNG phải ESM - giữ nguyên ngữ nghĩa `require()` và bảng tiền tố của
  backend-bundle). tsconfig khai `module`/`moduleResolution: node16` - vẫn ra
  CommonJS vì không package nào có `"type": "module"`; ĐỪNG quay về `"node"`
  (node10): TypeScript 7 đã gỡ nó và cổng `npm run typecheck:ts7` (CI) sẽ đỏ.
  `typescript` vẫn là 5.9 cho build/test/lint - TS 7 không có API JS mà Next,
  ts-jest, typescript-eslint cần; ĐỪNG cài TS 7 vào package.json (alias chiếm
  `.bin/tsc`). App là `.ts`/`.tsx`. `npm run typecheck` chạy cả hai. Đổi `.ts` mới nhớ thêm vào `references` của `tsconfig.json` gốc, thiếu là
  workspace đó **không được kiểm kiểu và không có gì báo lỗi**.
- **Service**: **không dấu chấm phẩy** (`.prettierrc.json` ghi đè `semi:false`
  cho `services/**/*.js`, `services/**/*.ts`, `packages/db/**`). App/package
  khác: **có** chấm phẩy, nháy đơn.
- **Backend dựng bằng `tsconfig.services.json`**, không phải `tsconfig.json`
  gốc: image Docker không COPY `apps/`, nên không có `@types/react` để dựng
  `packages/ui`.
- **DB**: chỉ qua `@tsumind/db`. Một database, một schema, hai service dùng chung.
- **`requireAdmin()` (content-service) và `requireOwner()` (auth-service) đọc `User.role` trong DB và FAIL CLOSED.**
  Không còn biến môi trường nào tắt được nó. `role` là union `Role` nên gõ sai là
  lỗi biên dịch, không phải một cổng lặng lẽ cho qua.
- **`INTERNAL_API_TOKEN` gác `/api` của content/identity** khi được đặt
  (không đặt = no-op). JWKS phát hành (`/.well-known/...`) nằm ngoài `/api`.
- **`backend-bundle` điều phối theo BẢNG TIỀN TỐ đường dẫn**, không mount chồng
  ba app. Mount thẳng thì request của app này đi vào app kia trước và dính cổng
  chặn `INTERNAL_API_TOKEN` của nó ⇒ route công khai (thời Con dấu: huy hiệu,
  JWKS) trả 401, **không có gì báo lỗi**. `/.well-known` nay thuộc content. Thêm route có tiền tố chưa
  nằm trong bảng ⇒ route đó **404 ở production** dù chạy service riêng vẫn sống.
  Sửa route thì sửa bảng trong `services/backend-bundle/src/index.ts`.
- **`/api` của content-service dùng XÁC THỰC TUỲ CHỌN, không phải chặn cứng.**
  Dự án/hồ sơ là nội dung công khai và BFF gọi SSR không mang Bearer
  token. Chặn cứng từng làm production **trống trơn** - `lib/api.js` nuốt 401
  thành `[]` nên triệu chứng là trang trống, không phải trang lỗi, và local
  không lộ ra vì `.env` bật `AUTH_DEV_BYPASS`. Đường ghi an toàn vì nằm dưới
  `/api/admin` và tự gọi `requireAdmin()` (đọc vai trò từ DB, fail closed).
  Thêm route ghi mới thì phải theo khuôn đó, đừng dựa vào middleware.
