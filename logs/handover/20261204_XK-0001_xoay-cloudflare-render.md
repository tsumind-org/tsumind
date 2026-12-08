# PHIẾU XOAY KHOÁ - khoá nội bộ console/edge

- **Mã phiếu**: XK-0001
- **Trạng thái**: ĐÓNG 08/12/2026 (nhóm A, B, C xong; khoá KÝ ở mục 5 theo dõi ở `docs/PLAN.md` Phase XK1 + HD-0029)
- **Người phát hiện**: phiên bộ quy ước `tsudev-standards` (phiếu cha `tsumind-standards/logs/handover/20261202-XK3_*`) - **Thời điểm**: 04/12/2026
- **Mức độ**: Cao
- **Căn cứ**: `SECURITY_BASELINE.md` v3.15.0 mục 12.3 điểm 3, [ADR-0019](agent tự xoay, bộ quy ước v13.29.0); mẫu `XOAY_KHOA.md`

> **KHÔNG ghi giá trị bí mật, kể cả một phần, vào phiếu này.**

## 1. Bí mật

| Tên biến / loại                                                                   | Dịch vụ + phạm vi                                               | Nơi lưu                                     | Nơi đang dùng                                                                |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| `EDGE_SIGNING_KEY`                                                                | Ký edge nội bộ (nhóm A)                                         | `~/.config/tsudev/keys/edge.env` (26/11)    | Worker frontend-main, `infrastructure/canh-site-cron`, auth-service (Render) |
| `EDGE_SIGNING_KEY_CONSOLE`, `INTERNAL_IDENTITY_SECRET_CONSOLE`, `NEXTAUTH_SECRET` | Console + định danh nội bộ (nhóm A)                             | `~/.config/tsudev/keys/console.env` (26/11) | Worker `tsudev-console`, `apps/id`, auth-service (Render)                    |
| `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD_CONSOLE`                                  | Định danh Cloudflare Access - KHÔNG phải bí mật, không cần xoay | `keys/console-access.env`                   | -                                                                            |

## 1b. Kiểm kê bổ sung (phiên bộ quy ước, 04/12/2026 chiều - chỉ TÊN secret qua Cloudflare API, không giá trị)

Phạm vi lớn hơn bảng mục 1: mọi giá trị từng nằm trên máy trước 29/11 (tệp `keys/*.env`, `.env*` của repo; `apps/frontend-main/.dev.vars`
ngày 03/08) coi như đã lộ. Tệp `.env*` sửa 01-03/12 KHÔNG chứng minh giá trị đã đổi.

| Worker                 | Secret (tên)                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tsudev`               | `EDGE_SIGNING_KEY`, `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `INTERNAL_API_TOKEN`, `INTERNAL_IDENTITY_SECRET`, `NEXTAUTH_SECRET`, `TURNSTILE_SITE_KEY` |
| `tsudev-console`       | `EDGE_SIGNING_KEY`, `INTERNAL_IDENTITY_SECRET_CONSOLE`, `NEXTAUTH_SECRET`, `CF_ACCESS_*` (không phải bí mật)                                                        |
| `tsudev-id`            | `EDGE_SIGNING_KEY`, `INTERNAL_IDENTITY_SECRET_ID`, `NEXTAUTH_SECRET`, `TURNSTILE_SITE_KEY`                                                                          |
| `tsudev-newsroom-cron` | `EDGE_SIGNING_KEY`, `INTERNAL_API_TOKEN`, `NEON_API_KEY`, `NEWSROOM_TICK_TOKEN`, `POST_VIEWS_TOKEN`, `RELEASE_INTEGRITY_TOKEN`, `TELEGRAM_BOT_TOKEN`                |
| Render `auth-service`  | Phiên repo đối chiếu (`render.yaml`)                                                                                                                                |

Nhóm theo ADR-0019: **A** (agent tự sinh, tự đặt): `EDGE_SIGNING_KEY*`, `INTERNAL_*`, `NEXTAUTH_SECRET`, `NEWSROOM_TICK_TOKEN`,
`POST_VIEWS_TOKEN`, `RELEASE_INTEGRITY_TOKEN`. **B**: `NEON_API_KEY` (tạo khoá mới qua Neon API bằng chính khoá cũ, đặt, kiểm chứng, xoá khoá
cũ). **C** (👤 bước web): `GITHUB_CLIENT_SECRET` (OAuth App → Generate new client secret), `GOOGLE_CLIENT_SECRET` (Google Cloud Console),
`TELEGRAM_BOT_TOKEN` (@BotFather `/revoke`). Trước hết hỏi: OAuth GitHub/Google còn cần sau ADR-0008 (không tài khoản/đăng nhập)? Không ⇒
gỡ secret + xoá OAuth App (cũng là xoay, rủi ro 0).

**Cách đặt không cần `wrangler login`** (ADR-0003): token tầng 1 `~/.config/tsumind/cloudflare-tsumind-workers.env`, API
`PUT /accounts/<id>/workers/scripts/<worker>/secrets` (body JSON `{"name","text","type":"secret_text"}` sinh bằng `jq` từ biến, không in);
Render: `~/.config/tsumind/render.env` + Render API env-vars. Thứ tự cho khoá dùng chung: đặt `*_PREV` = cũ ở MỌI nơi nhận → đặt khoá mới ở
mọi nơi → kiểm chứng → xoá `*_PREV`. `scripts/console-env-sync.sh` đang dùng `XDG_CONFIG_HOME=~/.config/wrangler-tsudev` (đăng nhập
wrangler dùng chung - trái ADR-0003): sửa sang token tầng 1 trong cùng Phase.

## 2. Lộ ở đâu, khi nào

- Tệp tạo trước 29/11/2026 trên ổ WSL, thời Windows chạy `infatica_agent.exe` (đọc được `\\wsl$`). Windows đã cài lại, ổ WSL giữ nguyên
  ⇒ coi như đã lộ (`SECURITY_BASELINE.md` 12.3, runbook sự cố tsuguard giai đoạn B).

## 3. Việc xoay - nhóm A, phiên repo này tự làm ngay (ADR-0019)

- [ ] Trước hết: dịch vụ nào còn chạy sau ADR-0008 (không tài khoản/đăng nhập)? Dịch vụ đã gỡ ⇒ xoá secret khỏi Worker/Render + xoá biến
      khỏi tệp, ghi "đã gỡ" ở mục 4 (cũng là xoay).
- [ ] `EDGE_SIGNING_KEY`: mã đã hỗ trợ `EDGE_SIGNING_KEY_PREV` (`packages/auth/src/edge.ts`) ⇒ đặt khoá cũ vào `_PREV`, khoá mới (CSPRNG,
      `openssl rand -base64 48`) vào `EDGE_SIGNING_KEY` ở MỌI nơi dùng, kiểm chứng, rồi xoá `_PREV`.
- [ ] Console: `scripts/console-env-sync.sh` (thêm cờ xoay cho khoá console nếu chưa có; `--xoay-nextauth` đăng xuất phiên một lần - chưa có
      người dùng thật nên chấp nhận được).
- [ ] Đặt secret qua stdin (`wrangler secret put`, Render API/dashboard), token tầng 1 theo ADR-0003 - KHÔNG `wrangler login` dùng chung.
- [ ] Kiểm chứng (`/health`, e2e console), ghi mục 4, cập nhật tệp `600`.

## 4. Kết quả

- <ngày> - <tên bí mật> - <nhóm> - <nơi đã cập nhật> - <cách kiểm chứng> - <đã thu hồi cũ: có/chưa> - <ai>
- 05/12/2026 - `EDGE_SIGNING_KEY`, `EDGE_SIGNING_KEY_CONSOLE`, `INTERNAL_IDENTITY_SECRET{,_ID,_CONSOLE}`, `INTERNAL_API_TOKEN`,
  `POST_VIEWS_TOKEN`, `RELEASE_INTEGRITY_TOKEN` - A - Render `tsudev-backend` + Worker `tsudev`, `tsudev-id`, `tsudev-console`,
  `tsudev-newsroom-cron` qua `_PREV` (`scripts/xoay-bi-mat.sh`, PR #498) - đo thẳng Render bằng khoá mới (edge/token/lượt xem/3 vùng danh
  tính qua cổng, khoá sai 401), `/api/search` đầu-cuối 200 đủ kết quả SAU khi xoá `_PREV`, log Render không có lượt `sai` - cũ: CÓ (xoá
  `_PREV`, huỷ `~/.config/tsudev/keys/{edge,console,id}.env`) - agent
- 05/12/2026 - `NEXTAUTH_SECRET` - A - 3 Worker (cùng giá trị) - `/api/auth/providers` 200; mọi phiên đăng xuất một lần - cũ: CÓ - agent
- 05/12/2026 - `NEWSROOM_TICK_TOKEN` - A - gỡ khỏi Worker cron (không mã nào đọc từ 29/10) - cũ: CÓ (đã gỡ) - agent
- 05/12/2026 - khoá bản kê `tsu-versions-2026` - ký - sinh `tsu-versions-2026b`, JWKS công bố cả hai (`VERSIONS_SIGNING_KEYS_NEXT`),
  phiếu HD-0029 cho app ghim thêm - cũ: CHƯA (máy chủ còn ký bằng khoá cũ tới khi app phát hành bản ghim mới) - agent
- 05/12/2026 - `RELEASE_SIGNING_KEY` - ký - chủ dự án chạy `scripts/xoay-khoa-phat-hanh.sh`: ký bằng `tsu-2026-12-97f5c9`, kid cũ vào
  RETIRED; JWKS 2 tên miền có cả hai, `/health` 200 - cũ: CHƯA (gỡ khỏi RETIRED sau khi xác nhận không còn bản cần ký lại) - chủ dự án + agent
- 07/12/2026 - tuyên bố liên tục khoá `tsumind.json` v2 (khoá cũ `compromised_suspected`, ký bằng khoá MỚI + Sigstore) - công bố tại
  `/.well-known/tsumind/key-continuity/` trên `tsumind.com` + `tsudev.com` (deploy `deploy-2026.12.07.1`) - đo 200, đúng Content-Type,
  khớp byte; CI main kiểm `--sigstore` đạt - agent
- 07/12/2026 - `NEON_API_KEY` - B - Worker `tsudev-newsroom-cron` (khoá Personal 05/11 không hạn ⇒ khoá project-scoped
  `canh-site-cron-20261207`, `scripts/xoay-neon-api-key.sh --dat`) - khoá mới đọc được hạn mức project TRƯỚC khi đặt (HTTP 200), Neon
  Console "Last used" 07/12 - cũ: CÓ (chủ dự án xoá) - chủ dự án + agent
- 07/12/2026 - `TELEGRAM_BOT_TOKEN` (+ `TELEGRAM_CHAT_ID`) - C - Worker `tsudev-newsroom-cron`; chủ dự án Revoke ở @BotFather, agent nhận qua
  `tsu-nhan-bi-mat` (không qua chat, xoá clipboard + Win+V) ⇒ `~/.config/tsumind/telegram-tsumind-canh.env` (600) ⇒ PUT qua Cloudflare API
  23:59 - `getMe` ok, `sendMessage` tin thử tới chat riêng ok - cũ: CÓ (Revoke) - chủ dự án + agent
- 08/12/2026 - `VERSIONS_RAISE_TOKEN` - A (chuỗi ngẫu nhiên, không phải token nền tảng) - agent sinh vào
  `~/.config/tsumind/versions-raise.env` (600) ⇒ Render API env-var (200) + deploy `dep-dcbof6c9v7es73c1q270` live ⇒ tsudisk Environment
  `versions` secret `TSU_VERSIONS_TOKEN` (`gh secret set -f` tệp tạm + `shred`; repo DUY NHẤT dùng, quét `.github` mọi repo) - kiểm:
  khoá mới ⇒ 409 `version_not_newer` (chấp nhận, không nâng), khoá sai ⇒ 401 - cũ: vô hiệu do thay thế - agent
- 08/12/2026 - `NEON_API_KEY` - B - Worker `tsudev-newsroom-cron`: project `tsudev` (id không đổi) chuyển từ org XÃ NÚI CẤM sang org
  TsuMIND (`org-small-smoke-07629388`, hạn mức Free riêng) ⇒ khoá project-scoped mới `tsudev-cron-han-muc` (chủ dự án tạo; agent nhận qua
  `tsu-nhan-bi-mat`, kiểm đọc được project TRƯỚC khi lưu) ⇒ `scripts/xoay-neon-api-key.sh --dat` - kiểm: API trả `org_id` TsuMIND,
  HTTP 200; nhịp cron `ok` - cũ: CÓ (chủ dự án xoá `canh-site-cron-20261207`; bản sao trên máy `shred`) - chủ dự án + agent
- 08/12/2026 - `GITHUB_CLIENT_SECRET` - C - Worker `tsudev`: chủ dự án đổi tên app OAuth thành TsuMIND + sinh secret mới; agent nhận qua
  `tsu-nhan-bi-mat` (xoá clipboard + Win+V), kiểm với GitHub bằng mã thử sai ⇒ `bad_verification_code` (khoá đúng) TRƯỚC khi đặt ⇒ PUT
  Cloudflare API (success) - kiểm: `/api/auth/providers` đủ github/google, chủ dự án đăng nhập GitHub ở `id.tsumind.com` thành công - cũ: CÓ
  (chủ dự án xoá secret cũ; bản sao trên máy `shred`) - chủ dự án + agent
- 08/12/2026 - `GOOGLE_CLIENT_SECRET` - C - Worker `tsudev`: client `TsuMIND web` (`40485542305-qt7f…`), Branding dự án `tsudev-com` đổi sang
  TsuMIND; agent nhận qua `tsu-nhan-bi-mat`, kiểm với Google bằng mã thử sai ⇒ `invalid_grant` (khoá đúng) TRƯỚC khi đặt ⇒ PUT Cloudflare
  API (success) - kiểm: providers đủ, chủ dự án đăng nhập Google thành công - cũ: CÓ (Disable rồi Delete; bản sao trên máy `shred`) -
  chủ dự án + agent. Ghi chú: dự án Google còn client của website cưới (`…5ihc…`) - phiếu XD-0033 ở repo `wedding-sumy` gỡ.
- Nhóm A, B, C: XONG. Còn lại DUY NHẤT khoá KÝ ở mục 5 - không phải bí mật agent xoay được; theo dõi ở PLAN Phase XK1 + HD-0029.

Xong thì đổi Trạng thái -> ĐÓNG và nhắn phiên bộ quy ước (cập nhật bảng XK3).

## 5. Bổ sung (phiên tsudev-5d, 05/12/2026) - khoá KÝ trên máy trước 29/11, ngoài phạm vi agent tự xoay

Kiểm siêu dữ liệu (không đọc giá trị): `~/.config/tsudev/keys/tsu-versions-2026.env` và `versions-signing-2026.env` ngày **26/11/2026**
⇒ theo mục 2 coi như đã lộ. Đây là khoá ký bản kê phiên bản (`VERSIONS_SIGNING_KEY`, kid `tsu-versions-2026`) mà app ghim lúc dựng
⇒ SECURITY_BASELINE 12.3 điểm 7: agent KHÔNG tự xoay khoá ký. Cần chủ dự án quyết: xoay theo `docs/release-signing.md` (phát bản app
ghim CẢ khoá mới ⇒ `VERSIONS_SIGNING_KEYS_RETIRED` ⇒ thay) hay chấp nhận rủi ro. Khoá bản phát hành `RELEASE_SIGNING_KEY` (kid
`tsu-2026-08-efdb94`) cùng tình trạng cần đối chiếu nơi lưu. Tuyên bố `tsumind.json` (DP-0005) chờ quyết định này rồi mới ký.
