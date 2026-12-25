---
paths:
  - "scripts/**"
  - "docker/**"
  - "render.yaml"
  - ".github/**"
  - ".husky/**"
  - "infrastructure/**"
  - "apps/*/wrangler.jsonc"
  - "apps/*/next.config.js"
  - "apps/*/package.json"
  - "**/Dockerfile"
  - ".env*"
  - "package.json"
  - ".prettierignore"
---

# Triển khai, CI, script, biến môi trường

- **Docker build context phải là gốc repo** - service phụ thuộc package nội bộ
  không có trên npm registry.
- **`main` CÓ ruleset bảo vệ** (từ 05/11/2026; đo 24/12/2026): 14 check bắt buộc + `strict`
  - mỗi PR phải cập nhật theo `main` rồi chạy lại CI trước khi merge
  (`gh pr update-branch <số>`). `.husky/pre-push` chặn sớm hơn ở máy (và chạy
  `topology:check` trên CẢ tệp chưa theo dõi - tệp nháp có cổng cứng chặn push).
- **`.env.local` THẮNG `.env.production` trong Next - đã từng thành lỗ hổng.**
  `apps/*/.env.local` là bản sao nguyên văn `.env` gốc, và lệnh deploy chạy trên
  máy dev. Ngày 16/08/2026 bản production đã mang theo một cờ bỏ qua xác thực:
  **ai cũng đăng nhập được vào tài khoản ADMIN bằng `devpass`**, site vẫn chạy
  bình thường, không có gì báo lỗi. Provider đó nay đã bị gỡ, nhưng LỖ HỔNG
  KHÔNG PHẢI LÀ NÓ: lỗ hổng là việc giá trị dev đi được vào bản dựng production,
  và biến dev tiếp theo sẽ mang tên khác. Vì thế deploy đi qua
  `scripts/deploy-frontend.js` - nó **dời `.env.local` ra khỏi đường lúc dựng**.
  Đừng gọi thẳng `opennextjs-cloudflare deploy`. Nghiệm thu mỗi lần:
  `curl -s https://tsumind.com/api/auth/providers` phải CHỈ liệt kê provider đã
  cấu hình thật.
- **(cũ, vẫn đúng)** `NEXT_PUBLIC_*` được nội
  suy lúc build; `apps/*/.env.local` sinh tự động mỗi lần chạy dev và trỏ về
  `tsumind.localhost`; lệnh deploy chạy trên máy dev. Vì vậy `deploy`/`preview`/
  `upload` truyền biến thẳng vào shell qua `scripts/topology/prod-url.js` -
  biến shell thì Next không ghi đè. Bỏ đoạn đó là canonical, ảnh OG và
  `sitemap.xml` của production mang URL dev, **không có gì báo lỗi**.
- **Kế hoạch an toàn thông tin: `docs/security-plan.md`** - 12 khoảng trống đo
  được + Trung tâm an ninh phát hành. Phụ thuộc production phải giữ 0 High/Critical
  (`npm audit --omit=dev`); ĐỪNG `npm audit fix --omit=dev` - nó gỡ devDependencies
  (kể cả OpenNext) khỏi node_modules.
- **`wrangler logout && login` KHÔNG đổi tài khoản lệnh kế tiếp dùng** nếu còn
  `node_modules/.cache/wrangler/wrangler-account.json` (ở gốc VÀ ở
  `apps/frontend-main/`) - tệp đó ghim Account ID. Xoá cả hai. `wrangler whoami`
  không lộ chuyện này. Ngày 04/11/2026 một lần deploy rơi vào tài khoản sai đúng
  theo đường đó (Worker + bucket rác ở tài khoản `dieuhanhcongviecxanuicam`).
- **Xoá một service/thư mục ⇒ liệt kê test nằm TRONG nó mà canh thứ NGOÀI nó.**
  `cronContract.test.ts` (canh lịch cron giữ Neon ngủ) sống trong newsroom-service
  và bị xoá theo ở #99 dù chú thích dặn chuyển đi; CI xanh vì cổng bị xoá thì không
  đỏ. Khôi phục 05/11/2026 ở `apps/frontend-main/test/`.
- **Trước khi đẩy: `npm run test:cham`** (cũng chạy trong `.husky/pre-push`) - test của workspace bị chạm + workspace phụ
  thuộc + test đọc `.standards/`. Chọn test theo tên từng bỏ sót `trustData.test.ts` (#455). **Chờ CI: `npm run ci:cho -- <PR>`
  trong tiến trình nền**, KHÔNG `gh pr checks --watch`: khi GitHub suy giảm webhook nó báo `no checks reported` và thoát dù
  workflow đang chạy (03/12/2026). Chi tiết `docs/testing.md`.
- `.prettierignore` cố ý bỏ qua `documents-tsumind.md` và `CLAUDE.md` - prettier
  đánh số lại danh sách và escape ký tự trong hai file này. Đừng gỡ ra.
