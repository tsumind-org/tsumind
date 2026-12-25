---
paths:
  - "services/content-service/src/**"
  - "packages/trust-crypto/**"
  - "infrastructure/r2/**"
  - "docs/release-signing.md"
  - "apps/frontend-main/pages/api/releases/**"
  - "apps/console/lib/release*.ts"
---

# Bản phát hành: ký, niêm phong, R2

- **Bản phát hành: chữ ký và sha256 của tệp R2 chỉ do MÁY CHỦ tạo.** Client gửi
  `signature`/`signingKid` ⇒ 400; khai sha256 cho tệp R2 ⇒ 400; tệp chưa niêm
  phong (`POST /api/admin/releases/:id/seal`) không công bố được. Đường tải là
  URL presign GET - bucket R2 KHÔNG mở đọc ẩn danh, `endpoint/bucket/key` trần
  trả 403 (bản đầu làm đúng điều đó, và test khi ấy khẳng định chính URL trần).
  `RELEASE_SIGNING_KEY` thiếu ở production ⇒ backend từ chối khởi động (cố ý).
  Xoay khoá: chuyển khoá cũ vào `RELEASE_SIGNING_KEYS_RETIRED` TRƯỚC. Tên cũ
  `TRUST_SIGNING_*` không còn được đọc. Chi tiết: `docs/release-signing.md`.
- **Bucket R2 production cần CORS cho PUT từ trình duyệt** -
  `npm run r2:cors` (`infrastructure/r2/`). Khoá S3 của
  backend không đủ quyền tự đặt.
- **`packages/trust-crypto/pkg/trust_crypto.wasm` là artifact ĐƯỢC COMMIT.**
  Render dựng image Docker từ git và image không có Rust, nên không thể dựng lúc
  phát hành. Sửa `src/lib.rs` ⇒ chạy
  `npm --workspace packages/trust-crypto run build:wasm` rồi **commit lại
  `.wasm`**; quên là job "WASM" của CI đỏ vì artifact không khớp nguồn.
  Cần Rust ở máy dev (`rustup`, target `wasm32-unknown-unknown`) - chỉ để sửa
  mảnh đó, mọi thứ còn lại không cần.
- **`S3_ENDPOINT` và `S3_PUBLIC_ENDPOINT` khác nhau Ở DEV, TRÙNG NHAU ở
  production.** `S3_PUBLIC_ENDPOINT` chỉ phục vụ một việc: làm endpoint **ký URL
  presign**. Ở dev phải tách vì `S3_ENDPOINT` trỏ `minio:9000` trong mạng docker,
  trình duyệt không với tới. Ở production dùng R2 thì endpoint S3 API của R2 vốn
  đã công khai, nên cả hai cùng một giá trị. **Đừng đặt thành `cdn.tsumind.com`** -
  tên miền tuỳ chỉnh R2 không cài đặt giao thức chữ ký S3 (URL presign bị từ
  chối) và còn làm bucket thành công khai.
