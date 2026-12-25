---
paths:
  - "apps/**"
---

# Ba app Next.js: route proxy, ISR, dữ liệu

- **Trình duyệt KHÔNG gọi thẳng cổng service.** Mọi lời gọi qua route proxy
  `apps/*/pages/api/<domain>/[...path].ts`.
  Thêm endpoint ⇒ phải mở rộng proxy, nếu không CORS chặn.
- **Địa chỉ service lấy từ `apps/frontend-main/lib/services.ts` (`apps/console`, `apps/id` import lại từ đó)**, đừng khai lại
  `process.env.X_SERVICE_URL || 'http://…'` trong file mới - `topology:check`
  sẽ bắt.
- **Điều hướng trong site dùng href tương đối** - website chỉ còn MỘT origin.
  `MAIN_URL` của `@tsumind/ui` chỉ cho URL tuyệt đối thật sự cần (canonical, OG,
  mã nhúng huy hiệu).
- **Ngày giờ hiển thị đi qua `apps/frontend-main/lib/format.ts`**
  (`DD/MM/YYYY`, `HH:mm DD/MM/YYYY`). Đừng gọi thẳng
  `toLocaleDateString('vi-VN')` - nó bỏ số 0 đầu nên 05/08/2026 in ra `5/8/2026`.
- **`apps/*/.env.local` được sinh tự động** - sửa tay vô ích, lần chạy dev sau
  ghi đè. Sửa `.env` gốc.
- **7 trang đọc công khai là ISR, KHÔNG phải SSR** (`/`, `/projects`,
  `/changelog`, `/team` + 3 trang slug: dự án, app, hồ sơ): `getStaticProps` + `revalidate` (danh sách 1 giờ,
  slug 24 giờ, `notFound` 7 ngày - ĐỪNG hạ về phút: crawler × 300s từng làm Neon
  thức 18 giờ/ngày, `docs/free-tier.md`), cache trong
  R2 (`NEXT_INC_CACHE_R2_BUCKET`). Lỗi upstream lúc chạy ⇒ `keepStaleOnFailure()`
  NÉM để Next giữ bản cache tốt (trả `failed:true` thì Next cache luôn trang lỗi).
  `test/isrPages.test.ts` canh; đừng đưa trang per-user (`/search`, `/admin/*`)
  vào danh sách. Đã đo khi tắt backend: trang đã cache vẫn 200 đủ nội dung; slug
  CHƯA từng vào cache thì 503 + `Retry-After` qua `pages/_error.tsx` (mã lỗi
  `UPSTREAM_UNAVAILABLE`; đừng thêm `pages/500.tsx` - nó nuốt mã 503). Mỗi
  deploy đẩy lên R2 bản dựng lúc build (rỗng - máy build không có token prod):
  nó dựng lại sau 1s và `useRecoverBuildPlaceholder` tự nạp lại dữ liệu ở trình
  duyệt; vẫn đo lại sau 1 phút trước khi kết luận. `failed: true` trong props
  CHỈ có thể đến từ bản build - lúc chạy, lỗi luôn được NÉM.
- **IP người gọi ở BFF: chỉ qua `lib/clientIp.ts` (`CF-Connecting-IP`).** Phần tử
  đầu của `X-Forwarded-For` do NGƯỜI GỬI đặt được trên Cloudflare - đọc nó là
  cho kẻ tấn công vượt giới hạn đăng nhập theo IP (vá 05/11/2026, test quét nguồn).
- **Hook dữ liệu ở frontend: `lib/useLoader.ts`**, không `useEffect(() => { load() })`
  - eslint-plugin-react-hooks 7 cấm mẫu đó (`set-state-in-effect`). Hàm nạp nhận
  `AbortSignal`, kiểm `signal?.aborted` sau mỗi `await`. Đồng bộ state theo prop
  thì chỉnh trong render (so với lần trước), không trong effect.
