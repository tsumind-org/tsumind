# Kiểm thử

## Test đơn vị (service)

Mỗi service tự chạy test của mình - **không** có lệnh test ở gốc repo.

```bash
node scripts/with-env.js npm --workspace services/content-service test
node scripts/with-env.js npm --workspace services/storage-service test
node scripts/with-env.js npm --workspace services/auth-service test
node scripts/with-env.js npm --workspace services/backend-bundle test
node scripts/with-env.js npm --workspace apps/frontend-main test
```

`with-env.js` nạp `.env` gốc (cần `DATABASE_URL` của Postgres local cổng 5433 -
phần lớn test service là test TÍCH HỢP chạm DB thật). Tệp test TypeScript phải có
`export {}`, nếu không các biến top-level của nhiều tệp đụng tên nhau (TS2451).

Vài bộ canh đáng biết:

| File                                          | Giữ hợp đồng gì                                                       |
| --------------------------------------------- | --------------------------------------------------------------------- |
| `content-service/test/projectRelease.test.ts` | đường ghi bản phát hành, niêm phong sha256, chữ ký, đường tải presign |
| `content-service/test/releaseSigning.test.ts` | vòng khoá Ed25519, xoay khoá, tên biến `RELEASE_SIGNING_*`            |
| `content-service/test/authorDocs.test.ts`     | đường ghi tài liệu của AUTHOR                                         |
| `content-service/test/softDelete.test.ts`     | trigger chặn DELETE cứng                                              |
| `auth-service/test/useradmin.test.ts`         | trần cấp vai trò (`ASSIGNABLE_ROLES`)                                 |
| `backend-bundle/test/routing.test.ts`         | bảng tiền tố của tiến trình gộp - thiếu tiền tố là 404 ở production   |
| `apps/frontend-main/test/isrPages.test.ts`    | 7 trang đọc là ISR, lỗi lúc chạy GIỮ bản cache                        |

Dọn dữ liệu test: DELETE cứng bị trigger chặn - dùng
`SET LOCAL tsudev.allow_hard_delete = 'on'` trong cùng transaction.

Mỗi service export `app` và `startServer` riêng để test `supertest` được mà
không phải mở cổng.

## Test đầu-cuối (Playwright)

```bash
npm --prefix e2e install
npx playwright install --with-deps chromium   # lần đầu
npm --prefix e2e test
```

URL lấy từ `config/topology.json` - không đặt tay. Playwright **tự dựng** hai
frontend và `dev-proxy` (mục `webServer`), nên không cần chạy `npm run dev:local`
trước; đang chạy sẵn thì nó dùng lại.

Hai project, tách theo thứ chúng cần:

| Lệnh                  | Project   | Cần gì               | Ở CI |
| --------------------- | --------- | -------------------- | ---- |
| `npm run e2e:session` | `session` | hai frontend + proxy | ✅   |
| `npm run e2e`         | cả hai    | + MinIO              | ❌   |

`session` là lưới an toàn của việc tái cấu trúc cổng/tên miền: đăng nhập ở main,
bấm link điều hướng, phải sang đúng trang và **còn phiên**. Bản không cần trình
duyệt: `node scripts/check-session-sharing.js`.

Kịch bản duy nhất hiện có: `e2e/tests/sso-upload.spec.js` - đăng nhập, presign,
upload.

## Presign + upload: hai đường và cách chọn

PUT thẳng từ trình duyệt lên MinIO bằng URL presign **hay hỏng** khi host của
trình duyệt và host trong container khác nhau: chữ ký được ký cho một hostname,
trình duyệt lại phân giải sang hostname khác.

| Đường                | Cách đi                                              | Dùng khi            |
| -------------------- | ---------------------------------------------------- | ------------------- |
| Trực tiếp (thật)     | client xin `/api/presign` → PUT thẳng lên S3/R2      | production          |
| Dự phòng phía server | client xin `/api/presign` → POST `/api/upload?key=…` | CI, máy dev, Docker |

`E2E_FORCE_FALLBACK=1` ép dùng đường dự phòng. Compose đặt sẵn `=1` cho
`e2e-runner`. Đây là mặc định của CI vì nó chạy ổn ở mọi môi trường.

Muốn nghiệm thu đường trực tiếp thì chạy runner **bên trong** mạng compose với
`E2E_FORCE_FALLBACK=0`, khi đó tên host giữa các container mới khớp:

```bash
docker compose up -d minio postgres redis content-service \
                     storage-service frontend-main
docker compose build e2e-runner
docker compose run --rm -e E2E_FORCE_FALLBACK=0 e2e-runner
```

Mã liên quan: `e2e/tests/upload.spec.js` (project `full-stack`), và
`services/storage-service/src/index.js` (`/api/presign`, `/api/upload`).

## Trước khi đẩy và khi chờ CI (sự cố PR #455, 03/12/2026)

**Chạy đủ test theo đồ thị phụ thuộc, không theo tên.** `npm run test:cham` (cũng chạy trong `.husky/pre-push`) lấy mọi
workspace có tệp đổi so với `origin/main`, cộng workspace phụ thuộc vào nó (lan truyền), cộng workspace có test đọc
`.standards/` khi bộ quy ước đổi. Workspace cần Postgres mà cổng 5433 không mở bị BỎ QUA kèm cảnh báo - đó chưa phải xanh,
CI mới là nơi kết luận. Bài học gốc: đổi `ecosystem.ts` (packages/ui), chỉ chạy test theo tên ⇒ `trustData.test.ts` của
frontend đọc danh bạ qua `@tsumind/ui` đỏ trên CI.
Nó đọc CÂY LÀM VIỆC (`HEAD`), nên `.husky/pre-push` CHẶN khi đẩy một nhánh khác nhánh đang mở - 03/12/2026 đẩy `fix/lo1-id-dieu-huong`
khi đang mở nhánh tài liệu thì nó báo "không workspace có test nào bị chạm" và không chạy test nào. `git switch` sang nhánh rồi đẩy.

**Chờ CI bằng `npm run ci:cho -- <PR|SHA>` trong tiến trình nền**, không bằng `gh pr checks --watch`:

| Triệu chứng                                                                    | Nguyên nhân thật                                                                                                                     | Cách xử lý                                                                               |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `gh pr checks` báo `no checks reported` ngay sau khi đẩy, `--watch` thoát mã 1 | Bảng check của PR (statusCheckRollup) đến qua webhook; GitHub suy giảm "Webhooks/Pull Requests" thì bảng trống dù workflow ĐANG chạy | `.standards/scripts/ci-cho.sh` hỏi Actions API theo SHA (`commits/<sha>/check-runs`)     |
| Không có run nào sau 10 phút                                                   | Sự cố GitHub Actions (02-03/12/2026: `Actions major_outage`, run trễ) hoặc `on:`/`paths-ignore` không khớp                           | Script tự tra githubstatus.com; có sự cố ⇒ chờ tới trần rồi thoát 3, không sửa workflow  |
| Check đỏ                                                                       | Test hỏng thật                                                                                                                       | Script in tên job + dòng `FAIL`/`●` từ `--log-failed`; sửa, `npm run test:cham`, đẩy lại |

Mã thoát `ci-cho.sh`: 0 xanh · 1 đỏ · 2 hết trần · 3 không có run và GitHub đang sự cố · 4 lỗi dùng/công cụ · 5 xanh nhưng thiếu check bắt buộc · 6 PR đã gộp/đóng trong lúc chờ. Check kẹt `in_progress`
dù đã có kết luận (GitHub, 15/12/2026) được tính là xong; PR vẫn BLOCKED thì chạy dòng `gh run rerun --job` script in ra.

## Cổng CI

`.github/workflows/ci.yml` chạy ba job trên mọi PR và trên push vào
`main` / `feat/**`:

1. **Lint & format** - `npm run format:check` + `npm run lint`.
2. **Migrate & test services** - dựng Postgres 16, `db:generate`, `db:migrate`
   (`prisma migrate deploy`), rồi test cả ba service.
3. **Build frontends** - `db:generate` rồi build cả hai app Next.

Ba lỗi CI hay gặp và nguyên nhân thật:

- **Job build đỏ mà không đụng gì tới frontend** → đổi `schema.prisma` mà quên
  `npm run db:generate`, client Prisma sinh ra không khớp.
- **Job test đỏ ngay bước migrate** → đã sửa một file migration cũ. Migration đã
  áp dụng là bất biến; tạo migration mới thay vì sửa file cũ.
- **`format:check` đỏ mà máy mình sạch** → file nằm trong `.prettierignore` ở
  máy nhưng CI vẫn kiểm phần khác, hoặc quên chạy `npm run format`.

- **Job WASM đỏ ở bước `cargo audit` mà không ai đụng Rust** → RustSec vừa thêm cảnh báo (lỗ hổng, crate
  hết bảo trì hay bị rút) cho một phụ thuộc của `packages/trust-crypto`; `--deny warnings` làm đỏ cả
  cảnh báo không phải lỗ hổng - cố ý, vì đây là thành phần ký bản phát hành. Xử lý theo thứ tự: nâng/thay
  crate (`cargo update -p <crate>`, rồi `build:wasm` + commit `.wasm`); không nâng được thì thêm ngoại lệ vào
  `packages/trust-crypto/audit.toml` (`[advisories] ignore = ["RUSTSEC-..."]`) KÈM mục RC mới trong
  `docs/THREAT_MODEL.md` mục 5 (lý do + điều kiện mở lại). Không gỡ `--deny warnings` để cho xanh.

E2E chia làm hai project, và chỉ MỘT trong hai chạy trong CI:

| Project      | Tệp              | Cần gì               | Trong CI           |
| ------------ | ---------------- | -------------------- | ------------------ |
| `app`        | `smoke.spec.js`  | Postgres + 3 service | ✅ (job `e2e-app`) |
| `full-stack` | `upload.spec.js` | thêm MinIO           | ❌ chạy tay        |

Thêm tệp spec mới thì phải khai vào `testMatch` của một project - Playwright
**không** tự nhặt. Quên là spec đó im lặng không bao giờ chạy, và triệu chứng
duy nhất là số test không tăng.

Chạy `full-stack` bằng tay trước khi đụng vào luồng upload.

### Cổng tốc độ - `npm run e2e:toc-do` (ECO-f, 17/12/2026)

Bước cuối của job E2E, trên bản `next build` + `next start`: `/`, `/apps`, `/hop-tac/files` phải đạt **LCP ≤ 2,5 s, CLS ≤ 0,1**
(Lighthouse, điện thoại + 4G mô phỏng) và **INP ≤ 200 ms** (chạm thật vào nút, hãm CPU theo `benchmarkIndex` của máy). Lấy trung vị
3 lượt. Nhật ký CI có dòng `[toc-do]` cho từng trang, kèm phần tử LCP và số đo từng nút.

- Đo trang thật: `E2E_NO_WEBSERVER=1 E2E_TOC_DO=1 E2E_MAIN_URL=https://tsumind.com npx playwright test --config=e2e/playwright.config.js --project=toc-do`
- Máy dev đang tải nặng thì INP/TBT sai gấp vài lần. So trước/sau bằng thời gian CPU (`tdur` trong trace), đừng so đồng hồ.
- Đổi nhãn nút trên ba trang thì sửa `TRANG` trong `e2e/tests/toc-do.spec.js`.

### Clean Codebase - `npm run knip`

Bước cuối của job **Lint & format** (`.standards` `PROJECT_STRUCTURE.md` mục 3.1): tệp
không ai gọi, export không ai dùng, phụ thuộc thừa hoặc chưa khai ⇒ đỏ. Cấu hình ở
`knip.json` (JSON thuần, không nhận chú thích - lý do từng ngoại lệ ghi ở đây):

- **`.gitignore` có `*password*`** (chặn lộ bí mật) nên khớp luôn
  `services/auth-service/src/password.ts`, mà knip bỏ qua tệp bị gitignore ⇒ tệp đó
  phải khai tường minh làm `entry`. Thiếu dòng đó, knip báo `@node-rs/argon2` thừa -
  gỡ theo là đăng nhập production chết.
- **Móc chỉ cho test** (`_resetJti`, `_setPlayFetch`, `verifyKeyIds`...) được test gọi
  qua `require('../src/x')` nên knip không thấy: gắn thẻ `@testonly` trong JSDoc
  (`"tags": ["-testonly"]`). Đừng dùng thẻ đó cho export của mã chạy thật.
- **`ignoreDependencies`**: `@prisma/client` (đến qua `@tsumind/db`, một phiên bản duy
  nhất), `next-auth` ở gốc (dedup có chủ đích - một bản cho cả app và Storybook),
  `dotenv`/`nodemon`/`sharp`/`@aws-sdk/client-s3` (script gốc và `packages/brand`
  mượn bản đã hoisted của workspace), `@storybook/react` (peer của `react-vite`).
- Script CLI (`scripts/**`, `packages/brand/*.js`, `services/*/scripts/**`) là `entry`:
  chạy bằng tay, không ai `import`. Script hết đời thì XOÁ, đừng để nằm đó.
- Duplicate exports tắt: không còn `export default` trùng export có tên (đã gỡ 24/11/2026);
  viết component mới thì chỉ export có tên.

## Cổng PR và quét bảo mật (A4, 05/11/2026)

Ngoài `ci.yml`, mỗi PR còn qua hai workflow nữa. Tên job là tên check trong
branch protection - đổi tên thì cập nhật branch protection cùng lúc.

| Workflow            | Job                 | Chặn gì                                                       |
| ------------------- | ------------------- | ------------------------------------------------------------- |
| `security-scan.yml` | `gitleaks`          | secret bị commit (toàn lịch sử tới HEAD)                      |
| `security-scan.yml` | `npm-audit`         | High/Critical trong phụ thuộc production                      |
| `pr-gates.yml`      | `dependency-review` | PR **thêm/nâng** một gói có lỗ hổng High+                     |
| `pr-gates.yml`      | `actionlint`        | workflow sai cú pháp, biểu thức, shell (kèm shellcheck)       |
| `pr-gates.yml`      | `zizmor`            | lỗ hổng trong workflow: tiêm biểu thức, quyền thừa, token sót |
| `pr-gates.yml`      | `trivy-config`      | Dockerfile cấu hình sai; ngoại lệ ở `.trivyignore.yaml`       |
| `scorecard.yml`     | `scorecard`         | KHÔNG chặn - chấm điểm chuỗi cung ứng, đẩy SARIF vào Security |

Ba quy tắc khi sửa workflow:

- **Action ghim SHA đầy đủ kèm chú thích tag** (`@<40 ký tự> # v7.0.1`).
  Dependabot (`github-actions`) nâng cả hai cùng lúc. Kiểm SHA khớp tag:
  `gh api repos/<owner>/<repo>/commits/<tag> --jq .sha`.
- **Công cụ CLI tải dạng binary ghim phiên bản + sha256**, không qua action bên
  thứ ba - xem đầu `pr-gates.yml`.
- **Không thêm workflow CodeQL**: repo dùng CodeQL default setup, workflow nâng
  cao sẽ xung đột. Tải SARIF của công cụ khác bằng `codeql-action/upload-sarif`
  với `category` riêng thì được.

Chạy trước khi đẩy (tải binary cùng phiên bản ghi trong `pr-gates.yml`):
`actionlint`, `zizmor --offline .github/workflows`,
`trivy config --ignorefile .trivyignore.yaml --severity HIGH,CRITICAL .`.
Thêm ngoại lệ Trivy thì ghim CẢ `id` LẪN `paths`, rồi chạy lại **không có**
`--ignorefile` để chắc tệp ngoại lệ thật sự được đọc.
