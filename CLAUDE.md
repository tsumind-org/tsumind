# CLAUDE.md - tsumind

@AGENTS.md

Website cá nhân để **phát hành file cài đặt của các app tự phát triển** (SHA-256
do máy chủ tính + chữ ký Ed25519), kèm dự án & bản quyền, hướng dẫn cài đặt, xác
thực. Monorepo npm workspaces. Toà soạn Agent AI (gỡ 29/10/2026) và Con dấu tín
nhiệm (gỡ 04/11/2026, dữ liệu DROP 05/11/2026) KHÔNG còn tồn tại - đừng dựng lại.
Repo: Public (từ 21/08/2026), `github.com/tsumind-org/tsumind`.

> File này là NGỮ CẢNH TĨNH được nạp + cache ở đầu MỌI phiên. Đọc kỹ một lần,
> tuân thủ suốt phiên. **Đừng sửa file này giữa phiên** - sửa là bust cache toàn
> bộ phía sau. Cần sửa thì dồn về cuối phiên.

⚠️ **Bắt đầu phiên: `AGENTS.md` đã nạp ở dòng đầu; đọc tiếp
[`logs/STATE.md`](logs/STATE.md) và phiếu MỞ mới nhất trong `logs/handover/`.**
Hàng đợi việc nằm ở đó, không còn ở `HANDOFF.md`. Khoá file mình sẽ sửa vào
`logs/LOCKS.md` trước khi bắt tay.

[`HANDOFF.md`](HANDOFF.md) nay chỉ còn hai việc: nhật ký từng phiên (§0) và kho
kỹ thuật đã trả giá để học (§0.7). Trạng thái production mới nhất nằm ở phiếu
bàn giao mới nhất trong `logs/handover/`, không ở HANDOFF.md.

`HANDOFF.md` §0.7 ghi **mười sáu kỹ thuật đã trả giá để học**. Bốn cái đắt nhất,
vì mỗi cái đều từng để một sự cố sống nhiều ngày mà không ai biết:

- **Mã 200 không chứng minh trang có nội dung** - `lib/api.ts` nuốt lỗi thành
  `[]`, nên backend 500 vẫn cho ra trang 200 rỗng.
- **Lỗi chỉ tồn tại trên HTTPS thì không bộ test nào ở đây bắt được** - dev và
  E2E chạy `http://localhost`; canh những thứ đó bằng test quét NGUỒN.
- **Một tiến trình treo không để lại log** - hỏi trạng thái từng bước, và lắp
  trần thời gian vì nó SINH RA bằng chứng chứ không chỉ chặn thiệt hại.
- **Công cụ ĐO có thể sai theo kiểu trông y hệt lỗi thật** - số đo bất thường dồn
  vào MỘT thành phần và biến mất ở một chế độ thì nghi công cụ trước, nghi mã sau.

Xong hết §1 thì xoá phần §1 của `HANDOFF.md`; giữ §0 và §0.7 - đó là nhật ký và
kho bài học, không phải việc còn dở.

## Bản đồ

**Nguồn sự thật về cổng/tên miền là `config/topology.json`**, không phải bảng
này. Đổi cổng ⇒ sửa ở đó rồi `npm run topology:gen`. `npm run topology:check`
(trong CI và `.husky/pre-push`) chặn hardcode mọc lại.

Ở dev chỉ có **một cổng công khai**: `scripts/dev-proxy.js` nghe 8080 và phân
biệt bằng subdomain, đúng hình trạng production.

| Thành phần                | Địa chỉ dev                        | Cổng nội bộ | Ghi chú                          |
| ------------------------- | ---------------------------------- | ----------- | -------------------------------- |
| `apps/frontend-main`      | `tsumind.localhost:8080`            | 3000        | Next 16 · trang chính: dự án + tải app, `/install`. Quản trị ở `apps/console`, đăng nhập ở `apps/id` |
| MinIO / R2                | `cdn.tsumind.localhost:8080`        | 9000        | đích của URL presign             |
| `services/content-service`| *(chỉ SSR/BFF)*                    | 4001        | dự án, hồ sơ, bản phát hành (ký + niêm phong) |
| `services/auth-service`   | *(chỉ SSR/BFF)*                    | 4004        | mật khẩu, 2FA, passkey - RANH GIỚI BẢO MẬT |
| PostgreSQL                | -                                  | 5433        | cluster user-space, **không** phải 5432 |

⚠️ **Production KHÔNG chạy hai tiến trình như bảng trên.** Hai service backend
gộp thành MỘT tiến trình `services/backend-bundle` (cổng 4000, `npm run
dev:merged`). Render free chỉ cho 750 giờ instance/tháng cho cả tài khoản; nhiều
tiến trình chạy liên tục thì không giữ ấm được cái nào. Dev vẫn chạy riêng từng cổng cho dễ lặp. Blog, trang
Tài liệu và `storage-service` đã GỠ 24/12/2026 (dữ liệu trong DB giữ nguyên) - đừng dựng lại.

`packages/`: `@tsumind/db` (Prisma) · `@tsumind/auth` (kiểm danh tính + phân quyền
dùng chung) · `@tsumind/identity-token` (hợp đồng khẳng định danh tính BFF→service,
dùng chung giữa Workers và Node) · `@tsumind/trust-crypto` (Ed25519 bằng Rust→WASM,
nay ký BẢN PHÁT HÀNH - tên package giữ từ thời Con dấu) · `@tsumind/ui` (design system) ·
`@tsumind/types` · `brand/` (ảnh nguồn) · `observability/`
(thư mục thuần, không phải workspace). `@tsumind/utils` **đã bị gỡ 20/08/2026** -
nó chứa đúng một hàm và không nơi nào dùng; đừng dựng lại chỉ để có chỗ đặt.

## Chạy local

```bash
npm install && cp .env.example .env
npm run dev:full     # lần đầu: dựng DB + generate + migrate + seed + chạy
npm run dev:local    # các lần sau
```

Mở ở **http://tsumind.localhost:8080**.
`*.localhost` tự trỏ loopback - không phải sửa `/etc/hosts`. Proxy hỏng thì
`DEV_PROXY=0 npm run dev:local` quay về gõ thẳng cổng từng app.

Đăng nhập dev: `tsumind`=OWNER · `alice`=MEMBER · `bob`=AUTHOR, mật khẩu
`tsumind-dev-2026!` (do `npm run db:seed:dev` đặt - hash Argon2id THẬT, đi qua
đúng đường của production). **Không còn** "bất kỳ username + devpass".

⚠️ Vào bằng `localhost:3000` hay `127.0.0.1:3000` thì **đăng nhập không chạy**:
cookie phiên mang `Domain=.tsumind.localhost` nên không gắn được vào host khác.

Test theo workspace, **không** có lệnh test ở gốc:
`npm --workspace services/<tên> test`. `packages/ui` cũng có test - đó là cổng
tương phản của hệ token màu, chạy trên cả hai chế độ (Sáng, Tối). Cổng chung:
`npm run format:check` · `npm run lint` · `npm run typecheck` ·
`npm run topology:check` · `npm run tokens:check`.

Chi tiết → `docs/development.md`.

## Tài liệu - đọc CHỌN LỌC theo task

Mục lục: `docs/README.md`. Theo vùng: kiến trúc → `docs/ARCHITECTURE.md` ·
chạy local → `docs/development.md` · địa chỉ chính tắc → `docs/url-convention.md` ·
auth/RBAC → `docs/auth.md` · test/CI → `docs/testing.md` · giao diện →
`docs/design-system.md` · production → `docs/deployment.md` · phát hành app
(R2, niêm phong, ký) → `docs/release-signing.md` · hạn mức 0đ → `docs/free-tier.md`. Quy ước dùng chung nằm ở `.standards/` (bản chỉ-đọc, phiên
bản ở `.standards-version`) - `docs/` **không giữ bản sao nào** của chúng từ
24/08/2026.

Hai đề xuất đẩy ngược về bộ quy ước (`docs/token-upstream-proposal.md`, `docs/structure-upstream-proposal.md`) là **hồ sơ đã
đóng**, giữ làm số đo tham chiếu và ví dụ mẫu, không phải việc còn dở; repo này HẾT LỆCH từ v2.8.0 (25/08/2026).

`documents-tsumind.md` là **đặc tả yêu cầu**, không phải mô tả hiện trạng. Mã
nguồn là hiện trạng; TSD là đích đến.

## Quy ước chung

- **TypeScript ở khắp nơi**; service biên dịch ra CommonJS. `typescript` giữ 5.9, ĐỪNG cài TS 7 vào package.json.
  Workspace `.ts` mới ⇒ thêm vào `references` của `tsconfig.json` gốc, thiếu là không được kiểm kiểu mà không báo lỗi.
- **Dấu chấm phẩy**: `services/**` và `packages/db/**` KHÔNG dùng; app/package khác CÓ, nháy đơn.
- **Gạch ngang: CHỈ dùng `-` (hyphen, U+002D)** ở mọi nơi - code, comment, chuỗi
  hiển thị, tài liệu, log, commit. **KHÔNG dùng em-dash `—` (U+2014)**: nó phá
  tính thống nhất của giao diện, khó gõ, và không nhất quán giữa các file. En-dash
  `-` (U+2013) chỉ chấp nhận cho khoảng số (`3-5`, `:4001-:4005`) nhưng nên ưu
  tiên `-`. Ngoại lệ DUY NHẤT: file migration đã áp dụng là BẤT BIẾN - không sửa
  kể cả em-dash trong comment (lệch checksum). Quy ước gốc: `AGENTS.md` §6.
- **Commit**: Conventional Commits.

## Quy tắc theo vùng mã - `.claude/rules/`

Mỗi tệp tự nạp khi công cụ Read mở tệp khớp `paths:` của nó. **Đọc hay sửa bằng Bash (`sed`, `grep`), hoặc chạy lệnh mà
không mở tệp nào, thì KHÔNG tự nạp** ⇒ `MUST` đọc tệp của vùng đó trước khi sửa hay chạy lệnh.

| Sắp làm gì                                                       | Đọc trước                          |
| ---------------------------------------------------------------- | ---------------------------------- |
| Route Express, `backend-bundle`, `tsconfig`                      | `.claude/rules/dich-vu.md`         |
| Đăng nhập, danh tính, vai trò, useradmin, 2FA, bí mật nội bộ     | `.claude/rules/xac-thuc.md`        |
| `schema.prisma`, migration, seed                                 | `.claude/rules/co-so-du-lieu.md`   |
| Phát hành app, khoá ký, R2/S3, WASM                              | `.claude/rules/phat-hanh.md`       |
| Trang Next, route proxy, ISR, nạp dữ liệu                        | `.claude/rules/frontend.md`        |
| Màu, token, chữ, Tailwind, Storybook                             | `.claude/rules/giao-dien.md`       |
| Deploy, Docker, CI, script, biến môi trường, wrangler, xoá service | `.claude/rules/trien-khai.md`    |

Quy tắc mới: của một vùng thì thêm vào tệp vùng đó; chỉ quy tắc toàn repo mới vào `CLAUDE.md` (giữ dưới 200 dòng).

## Quy tắc cứng toàn repo

Bản tóm tắt cho lúc chạy lệnh; lý do và chi tiết ở tệp vùng.

- **⛔ KHÔNG BAO GIỜ tạo lại repo trùng tên cũ dưới tài khoản `tsudev-tsudev`** (`tsudev`,
  `tsudev-cwico`, `tsudev-swico`/`swico`, `tsudev-contact`, `tsudev-standards`, `tsudev-files`,
  `tsudev-trafficmonitor`) - kể cả fork hay đổi tên. Repo đã chuyển sang `tsudev-org` (09/11/2026);
  GitHub bỏ chuyển hướng ngay khi tên cũ bị chiếm lại ⇒ updater của bản app đã cài, winget, `git remote`,
  raw/codeload của bộ quy ước gãy IM LẶNG. Repo mới tạo trong `tsumind-org` (đổi tên từ `tsudev-org` 30/11/2026). Trong `tsumind-org` cũng KHÔNG tạo lại
  `tsudev-files`, `tsudev-contact`, `tsudev-swico`, `tsudev-cwico`, `tsudev-trafficmonitor` (đã đổi thành `tsufiles`,
  `tsucontact`, `tsuswico`, `tsucwico` 13-16/11/2026 và `tsutramon` 24/11/2026 - updater, Scoop, winget, link Release cũ
  sống nhờ chuyển hướng của các tên đó). Chuyển thêm repo: việc chuyển
  TẮT secret scanning + push protection + CodeQL default setup - bật lại (phiếu `20261109-03`). Quy tắc
  này cũng nằm ở `~/.claude/CLAUDE.md` cho mọi phiên trên máy.
- **Migration là BẤT BIẾN**, kể cả comment. Thứ tự phát hành: `db:migrate` lên Neon TRƯỚC, merge SAU; có DROP thì `pg_dump` trước nữa.
- **Đổi `schema.prisma` ⇒ `npm run db:generate`.**
- **Deploy frontend chỉ qua `scripts/deploy-frontend.js`**, không gọi thẳng `opennextjs-cloudflare deploy`: `.env.local` thắng
  `.env.production` nên giá trị dev lọt vào production mà không báo lỗi.
- **Phân quyền chỉ có MỘT nguồn: `User.role` trong DB, qua `@tsumind/auth`.** Đừng dựng lại `REQUIRE_ROLE_ENFORCEMENT`; OWNER chỉ cấp
  bằng seed/DB, không endpoint nào cấp được.
- **Không tự đổi `TOTP_ENCRYPTION_KEY`, `RELEASE_SIGNING_KEY`, `INTERNAL_IDENTITY_SECRET`**: hỏng 2FA, chữ ký, đăng nhập của mọi người.
- **Chữ ký và sha256 của tệp R2 chỉ do MÁY CHỦ tạo.** Bucket phát hành không mở đọc ẩn danh.
- **Token giao diện: sửa `tokens/extensions.tsumind-web.json`**, KHÔNG sửa `packages/ui/src/tokens.css` (tệp sinh).
- **ĐỪNG `npm audit fix --omit=dev`** - nó gỡ devDependencies khỏi `node_modules`.
- **Xoá service/thư mục ⇒ liệt kê test nằm TRONG nó mà canh thứ NGOÀI nó** rồi chuyển đi trước.
- **Trước khi đẩy: `npm run test:cham`. Chờ CI: `npm run ci:cho -- <PR>`** ở tiến trình nền, không `gh pr checks --watch`.
- **Phiếu `WEB` của toàn hệ nhận ở đây** (`AGENTS.md` B.1c): đối chiếu website sản phẩm thật rồi sửa
  `packages/ui/src/lib/ecosystem.ts`; trạng thái nền tảng ADR-0009 SUY RA (`ADR0009_PAUSED`), không gõ tay.

## Nhiều agent song song

8 agent chuyên trách định nghĩa ở `.claude/agents/`, sở hữu các vùng đường dẫn
tách rời. Bảng phân vai, thứ tự thay đổi xuyên vùng và giao thức: **`AGENTS.md`**.
Cần đổi file thuộc vùng agent khác ⇒ mô tả và báo lại, đừng tự sửa.

## Kỷ luật token (BẮT BUỘC)

1. **Định vị trước, đọc sau.** `grep -n` tìm dòng → `sed -n 'X,Yp'` đọc đúng
   đoạn. `content-service/src/index.ts` hơn 1000 dòng.
2. **Đọc theo bảng định tuyến** ở mục Tài liệu, không nạp cả `docs/`. Mỗi file
   thừa được trả tiền ở **mọi** lượt còn lại của phiên.
3. **Không bao giờ đọc**: `node_modules/`, `.git/`, `.next/`, `dist/`, `build/`,
   `coverage/`, `package-lock.json`, file nhị phân.
4. **Gộp lượt**: nhiều lệnh độc lập ⇒ một lượt nhiều tool call.
5. Đừng đọc lại file vừa sửa để kiểm tra; đừng tóm tắt lại ở mỗi lượt; chạy cổng
   kiểm tra một lần ở cuối cụm thay đổi.
6. Dùng **Standard cho mọi tác vụ** - không tự bật/gợi ý `/fast`.
7. Phiên dài thì đóng terminal, mở phiên mới. Ngữ cảnh cũ là chi phí chết.

**Xin xác nhận trước khi `git push` hoặc deploy.** Chỉ commit/push khi được yêu cầu.

# Compact instructions

Khi nén ngữ cảnh, giữ: mã Phase/phiếu đang làm, nhánh và số PR, tệp đang sửa cùng khoá ở `logs/LOCKS.md`, lỗi chưa xử lý kèm dòng output
then chốt, số đo production đã có, việc chủ dự án vừa chốt. Bỏ: nội dung tệp đã đọc, output CI đã xanh.
