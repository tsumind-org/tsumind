# THREAT_MODEL.md - tsumind.com

> Mô hình mối đe doạ STRIDE của website chính (`tsumind.com`, `id.tsumind.com`, `console.tsumind.com`) và backend Render.
> Bản đầy đủ đầu tiên: 13/12/2026 (Phase NN1b, `LANGUAGE_SELECTION.md` 5.2 điểm 5), tổng hợp từ
> [`security-plan.md`](security-plan.md) (12 khoảng trống G1-G12 + Trung tâm an ninh phát hành), [`auth.md`](auth.md),
> [`release-signing.md`](release-signing.md), [`deployment.md`](deployment.md), [`console-access.md`](console-access.md) và ADR
> trong [`adr/`](adr/). Chi tiết cơ chế nằm ở các tệp đó; tệp này chỉ ghi **mối đe doạ ↔ lớp chặn ↔ rủi ro tồn dư**.
>
> **Cập nhật khi**: thêm tính năng chạm dữ liệu, mạng hay quyền (viết mục ở đây TRƯỚC mã); thêm ranh giới tin cậy mới; một
> rủi ro tồn dư đóng hoặc mở. Mục "Rủi ro chấp nhận" là nơi duy nhất được trích khi dismiss cảnh báo (`SECURITY_BASELINE.md` 4.5).

## 1. Tài sản (xếp theo thiệt hại khi mất)

| #   | Tài sản                                                                                             | Nằm ở                                  | Mất/lộ thì sao                                                                       |
| --- | --------------------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------ |
| A1  | Khoá ký bản phát hành (`RELEASE_SIGNING_KEY`) + khoá ký bản kê phiên bản (`VERSIONS_SIGNING_KEY`)   | Render env; bản sao `age` ngoại tuyến  | Ký được tệp/bản kê giả mà app và người dùng kiểm vẫn thấy hợp lệ - hại MỌI người tải |
| A2  | Tệp phát hành                                                                                       | R2 riêng tư (presign GET)              | Phân phối mã độc dưới tên TsuMIND                                                    |
| A3  | Tài khoản OWNER/ADMIN + phiên của họ                                                                | DB `User`, phiên next-auth             | Toàn quyền nội dung, bản phát hành, tài khoản                                        |
| A4  | Bí mật liên service: `INTERNAL_IDENTITY_SECRET(_CONSOLE)`, `INTERNAL_API_TOKEN`, `EDGE_SIGNING_KEY` | Render + secret Worker                 | Giả danh tính BFF→service, vượt cổng chỉ-từ-Worker                                   |
| A5  | `TOTP_ENCRYPTION_KEY`, khoá ký OIDC, `NEXTAUTH_SECRET`                                              | Render / Worker                        | Giải mã bí mật 2FA; phát token OIDC giả cho app trong hệ; giả phiên                  |
| A6  | Dữ liệu người dùng (email, băm Argon2id, nhật ký bảo mật)                                           | Neon Postgres                          | Lộ dữ liệu cá nhân                                                                   |
| A7  | Tài khoản hạ tầng (GitHub org, Cloudflare, Render, Neon) + token máy agent                          | ngoài repo; `~/.config/tsumind/` (600) | Chiếm toàn chuỗi dựng-phát hành                                                      |
| A8  | Mã nguồn + CI (repo Public)                                                                         | GitHub `tsumind-org/tsumind`           | Chèn mã độc vào bản dựng                                                             |

## 2. Ranh giới tin cậy

```
[trình duyệt] --TB1--> [Worker Next: tsumind.com / id. / console. (sau Cloudflare Access)]
                            |  TB2: X-Tsu-Edge HMAC + khẳng định danh tính HMAC + INTERNAL_API_TOKEN
                            v
                       [backend-bundle Render] --TB3--> [Neon Postgres] · [R2]
[trình duyệt] --TB4 (PUT/GET presign)--> [R2]          [app TsuMIND đã cài] --TB5--> versions.json + JWKS (đọc, kiểm chữ ký)
[CI app trong hệ] --TB6 (x-versions-token hoặc OIDC)--> /api/versions/raise*      [GitHub CI/Dependabot] --TB7--> mã + artifact .wasm
[JS content-service] --TB8 (ABI con trỏ thô)--> [trust-crypto WASM, Rust]
```

## 3. STRIDE theo ranh giới

Cột "Tồn dư" chỉ ghi điều CÒN mở; `-` = không còn đường đã biết.

### TB1 - Trình duyệt ↔ Worker

| STRIDE | Mối đe doạ                                               | Lớp chặn                                                                                                                                                         | Tồn dư                                                      |
| ------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| S      | Đoán/nhồi mật khẩu, chiếm tài khoản                      | Argon2id (chỉ auth-service đọc băm); giới hạn tần suất đếm ở Postgres (G9) theo `CF-Connecting-IP` (không `X-Forwarded-For`); ADMIN+ bắt buộc TOTP (G6); passkey | Step-up chỉ nhận TOTP, chưa passkey (R3)                    |
| S      | Phiên bị đánh cắp dùng tiếp sau khi đổi mật khẩu/vai trò | `sessionVersion` thu hồi mọi phiên; vai trò đọc lại TỪ DB (`session-state`), không từ tham số `update()`                                                         | -                                                           |
| T      | XSS chèn script                                          | CSP băm + nonce, không `unsafe-inline` cho script (`csp.test.ts`); Markdown qua bộ lọc của trình soạn                                                            | -                                                           |
| T      | Clickjacking thao tác quản trị                           | `X-Frame-Options: DENY`, `frame-ancestors 'none'`                                                                                                                | -                                                           |
| T      | Đầu độc cache ISR                                        | Next/OpenNext vá (16.4.5+); lỗi upstream NÉM để giữ bản cache tốt (`keepStaleOnFailure`), trang per-user không vào ISR (`isrPages.test.ts`)                      | -                                                           |
| R      | Chối bỏ thao tác quản trị                                | `TrustAuditLog` chỉ-thêm + `prevHash` (G8); `SecurityEvent` theo user                                                                                            | Xoá dòng CUỐI chuỗi không lộ; chủ CSDL gỡ được trigger (R2) |
| I      | Lộ cấu hình dev vào bản production                       | `scripts/deploy-frontend.js` dời `.env.local` lúc dựng; nghiệm thu `/api/auth/providers` mỗi lần deploy                                                          | -                                                           |
| I      | Lộ hồ sơ người dùng                                      | Hồ sơ công khai chỉ khi chủ tài khoản bật VÀ đủ điều kiện (AUTHOR+ hoặc người đóng góp GitHub theo ID số); không đủ ⇒ 404 giống đường không tồn tại (ADR-0008)   | -                                                           |
| D      | Crawler đánh thức Neon, cạn hạn mức 0đ                   | Nhịp ISR 1 giờ/24 giờ, cache 404 slug 7 ngày ở Cache API, chỉ mục slug trong bộ nhớ (Phase NEON-HM); canh hạn mức + báo động Telegram                            | Hạn mức free-tier là trần cứng (R5)                         |
| E      | Tự nâng vai trò                                          | MỘT nguồn vai trò: `User.role`, mọi cổng quyền fail closed; OWNER chỉ cấp bằng seed; `ASSIGNABLE_ROLES` không có OWNER                                           | -                                                           |
| E      | Đường điều hành lọt vào site công khai                   | Điều hành chỉ ở `console.` sau Cloudflare Access + `requireConsole()` (vùng ký riêng); `check:public-bundle` (CI) quét bản dựng công khai                        | -                                                           |

### TB2 - Worker ↔ backend Render

| STRIDE | Mối đe doạ                                    | Lớp chặn                                                                                                                                                | Tồn dư                                                      |
| ------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| S      | Gọi thẳng Render, giả làm BFF                 | `X-Tsu-Edge` HMAC theo thời điểm + method + path (chế độ `chan` ⇒ 403); `INTERNAL_API_TOKEN` gác `/api`; khẳng định danh tính ký HMAC, kiểm bằng `jose` | Một bí mật lộ ⇒ xoay qua `_PREV` (`scripts/xoay-bi-mat.sh`) |
| S      | Khẳng định vùng main dùng cho route điều hành | Bí mật vùng console riêng (`INTERNAL_IDENTITY_SECRET_CONSOLE`); backend từ chối vùng main ở route điều hành                                             | -                                                           |
| T      | Route mới lọt khỏi bảng tiền tố               | `backend-bundle` điều phối theo bảng tiền tố; proxy BFF danh sách trắng (nhánh chưa khai ⇒ 404)                                                         | -                                                           |
| I      | Log chứa dữ liệu nhạy cảm/log-injection       | Bộ lọc log-injection ở `edge.ts`; không log token                                                                                                       | -                                                           |
| E      | Claim `role` trong khẳng định nâng quyền      | Claim chỉ tham khảo, vai trò đọc từ DB (có test canh)                                                                                                   | -                                                           |

### TB3 - Backend ↔ Neon / R2

| STRIDE | Mối đe doạ                      | Lớp chặn                                                                                                                                         | Tồn dư                                        |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| T      | Tệp phát hành bị thay trong R2  | sha256 + chữ ký do MÁY CHỦ tạo lúc niêm phong; kiểm toàn vẹn định kỳ (cron) - lệch ⇒ gỡ công bố + báo động (G5); niêm phong lại tệp đã đổi ⇒ 409 | -                                             |
| T      | Migration làm hỏng/xoá dữ liệu  | Migration bất biến; xoá cứng bị trigger chặn; `pg_dump` 18 mã hoá `age` TRƯỚC migration có DROP; `migrationGate`                                 | -                                             |
| I      | Lộ dữ liệu qua bản sao lưu      | Dump mã hoá `age`, bản rõ `shred` (G12)                                                                                                          | -                                             |
| E      | Một role DB dùng chung mọi việc | -                                                                                                                                                | Backend và máy agent cùng `neondb_owner` (R4) |

### TB4 - Trình duyệt ↔ R2 (presign)

| STRIDE | Mối đe doạ                    | Lớp chặn                                                                                                                               | Tồn dư                                                                                  |
| ------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| T      | Tải lên tệp sai loại/khổng lồ | `ContentLength` ký vào URL PUT; đuôi theo danh sách trắng từng nền tảng; `contentType` do máy chủ suy; magic bytes lúc niêm phong (G3) | -                                                                                       |
| T      | Tệp phát hành chứa mã độc     | Tra băm VirusTotal lúc niêm phong, `malicious >= 1` ⇒ chặn công bố (G4)                                                                | Thiếu khoá API ⇒ `CHUA_QUET`, trang nói rõ; máy dựng nhiễm mà VirusTotal chưa biết (R1) |
| I      | Liệt kê/đọc bucket ẩn danh    | Bucket riêng tư, chỉ presign GET ngắn hạn; CORS chỉ origin hệ                                                                          | -                                                                                       |

### TB5 - App đã cài ↔ bản kê phiên bản + JWKS

| STRIDE | Mối đe doạ                                  | Lớp chặn                                                                                                                            | Tồn dư                                                                                              |
| ------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| S/T    | Bản kê giả đẩy app tới tệp độc              | `versions.json` ký Ed25519 tách rời; app ghim khoá công khai lúc dựng; `kiemBanKe` từ chối ký bản kê sai ràng buộc                  | Khoá bản kê cũ nghi lộ còn ghim trong bản app cũ tới khi app phát hành bản mới (HD-0197, Phase XK1) |
| T      | Thay khoá mà không ai biết                  | Tuyên bố liên tục khoá `v: 2` ký Ed25519 + Sigstore keyless, công bố ở `/.well-known/tsumind/key-continuity/`, CI kiểm `--sigstore` | -                                                                                                   |
| D      | Bản kê không tải được ⇒ app khoá người dùng | Thiếu sản phẩm/kênh = "không có thông tin", không khoá; cache 300 s                                                                 | -                                                                                                   |

### TB6 - CI của app ↔ đường nâng phiên bản

| STRIDE | Mối đe doạ                            | Lớp chặn                                                                                                                                                               | Tồn dư                                         |
| ------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| S      | Ai đó nâng `latest` tuỳ ý             | `x-versions-token` riêng (thiếu cấu hình ⇒ 503) hoặc token OIDC khớp ID repo + Environment + `ref`; chỉ nâng tới phiên bản đã đo tải được; lịch sử `AppVersionHistory` | Token dùng chung giữa các repo app (R6)        |
| T      | URL trỏ ra ngoài Release của repo     | Chỉ host phát hành trong danh sách trắng, URL phải mang số bản; KHÔNG kiểm đúng repo của sản phẩm                                                                      | Bí mật của sản phẩm A đặt được URL repo khác   |
| S/D    | Nâng `latest_pre` khi chưa có bản thử | Cùng bí mật riêng; GitHub API xác nhận Release đúng thẻ, đã xuất bản, là pre-release; chỉ kênh `github`; API lỗi ⇒ không nâng                                          | Không ràng `<chủ>/<repo>` của URL với sản phẩm |

### TB7 - Chuỗi cung ứng (GitHub, phụ thuộc, artifact)

| STRIDE | Mối đe doạ                           | Lớp chặn                                                                                                                                                                                        | Tồn dư                                                                 |
| ------ | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| T      | Push thẳng/độc vào `main`            | Ruleset `main-protection`: 13 check bắt buộc + `strict`; CODEOWNERS; hook `pre-push`; gộp chỉ qua người duyệt theo ADR-0005/ADR-0024                                                            | Scorecard Branch-Protection (mục 5)                                    |
| T      | Phụ thuộc có lỗ hổng                 | `npm audit --omit=dev` = 0 High/Critical; Dependabot; CodeQL; gitleaks (binary ghim sha256); action ghim SHA; Rust: `cargo audit --deny warnings` + `clippy -D warnings` (job WASM, 13/12/2026) | G10: cảnh báo low ở phụ thuộc dev                                      |
| T      | `.wasm` commit không khớp nguồn Rust | Toolchain ghim (`rust-toolchain.toml`), `--remap-path-prefix`; CI dựng lại và `git diff --exit-code` artifact                                                                                   | -                                                                      |
| I      | Bí mật lọt vào git                   | gitleaks trong CI + push protection; Zero Secret Exposure (hook máy agent)                                                                                                                      | -                                                                      |
| E      | Token CI/máy agent quá rộng          | Token theo (tài khoản × nhóm quyền), có hạn, sổ hạn (ADR-0003 bộ quy ước); `permissions: contents: read` mặc định ở job                                                                         | Deploy production còn chạy từ máy, chưa tầng 0 qua CI (Phase TK2b, R7) |

### TB8 - JS ↔ `trust-crypto` (WASM)

| STRIDE | Mối đe doạ                                    | Lớp chặn                                                                                                                                                          | Tồn dư                                                                                    |
| ------ | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| T      | Đọc/ghi tràn bộ nhớ qua con trỏ của ABI       | `unsafe` CHỈ ở `src/ffi.rs` (`deny(unsafe_op_in_unsafe_fn)`, `// SAFETY:` từng khối); lõi `src/crypto.rs` `forbid(unsafe_code)`; độ dài chữ ký kiểm trước khi đọc | -                                                                                         |
| I      | Khoá riêng nằm lại trong bộ nhớ đã giải phóng | `dealloc` ghi 0 trước khi trả; hạt giống, DER, base64 trung gian `zeroize`; `SigningKey` zeroize khi drop                                                         | PEM vẫn nằm trong biến môi trường tiến trình Node (giới hạn thiết kế, ghi ở `src/lib.rs`) |
| T      | Đổi thư viện làm đổi byte chữ ký              | Vector RFC 8032 so từng byte (`cargo test`)                                                                                                                       | -                                                                                         |

## 4. Rủi ro tồn dư (theo dõi)

| #   | Rủi ro                                                                        | Mức        | Hướng xử lý / nơi theo dõi                                                       |
| --- | ----------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------- |
| R1  | Máy dựng nhiễm mã độc mà VirusTotal chưa nhận diện ⇒ tệp độc có chữ ký hợp lệ | Cao        | Dựng app trong CI có attestation (phạm vi từng repo app)                         |
| R2  | Nhật ký chỉ-thêm không chống được chủ CSDL; xoá dòng cuối chuỗi không lộ      | Trung bình | Neo băm chuỗi ra ngoài (`security-plan.md` giai đoạn 3)                          |
| R3  | Step-up chỉ TOTP, chưa passkey                                                | Thấp       | `security-plan.md` giai đoạn 3                                                   |
| R4  | Backend và máy agent dùng chung role `neondb_owner`                           | Trung bình | Phase TK2c (tách `tsumind_backend` + role migrate)                               |
| R5  | Hạn mức 0đ (Neon compute, Render giờ instance) là điểm DoS chi phí            | Trung bình | Phase NEON-HM; canh hạn mức + Telegram                                           |
| R6  | `VERSIONS_RAISE_TOKEN` dùng chung giữa CI các app                             | Thấp       | ĐÃ GIẢM (VR1): bí mật riêng từng sản phẩm, gỡ bí mật chung 25/12/2026; đích OIDC |
| R7  | Deploy production chạy từ máy agent (tầng 1), chưa qua CI tầng 0              | Trung bình | Phase TK2b                                                                       |
| R8  | Khoá bản kê cũ `tsu-versions-2026` nghi lộ còn được bản app cũ tin            | Trung bình | Phase XK1 / HD-0197: app phát hành bản ghim chỉ khoá mới                         |

## 5. Rủi ro chấp nhận / cảnh báo đã dismiss

Mỗi dòng: cảnh báo (công cụ, luật, vị trí) - vì sao không sửa ở mã - điều kiện mở lại. Dismiss trên GitHub PHẢI trích
đúng mục ở đây.

### RC-1 - CodeQL `js/file-access-to-http` ở `scripts/eco-contributors.js` (cảnh báo #168, #169)

- **Luồng bị báo**: tên repo đọc từ `packages/ui/src/lib/ecosystem.ts` (tệp trong repo) đi vào URL `api.github.com/repos/<repo>`.
- **Vì sao chấp nhận**: đó chính là chức năng của script (đếm contributors của các repo trong danh bạ, chạy tay hoặc trong
  workflow hằng tuần). Dữ liệu là tệp đã qua review trong repo, không phải đầu vào người dùng; mọi tên repo phải khớp
  `REPO_RE`/`UPSTREAM_RE` (chỉ `tsumind-org/*`, `tsudev-tsudev/*` không mang tên cũ) trước khi gửi, nên không dựng được URL
  tới máy chủ khác hay đường dẫn API khác. Không gửi nội dung tệp nào ngoài tên repo.
- **Dismiss**: "Won't fix" kèm trích "THREAT_MODEL.md RC-1".
- **Mở lại khi**: script đọc thêm nguồn dữ liệu ngoài repo, hoặc bỏ/nới `REPO_RE`.

### RC-2 - CodeQL `js/missing-rate-limiting` ở `/api/identity/consent` (cảnh báo #244, #245)

- **Luồng bị báo**: route có kiểm danh tính mà CodeQL không thấy bộ giới hạn lượt gọi.
- **Vì sao chấp nhận**: báo nhầm. Bộ giới hạn `identity-chung` (`@tsumind/ratelimit`, 120 lượt/phút/tài khoản) đứng trước `auth` cho
  mọi `/api/identity`; CodeQL chỉ nhận `express-rate-limit`. #245 là #244 báo lại khi quét `main`.
- **Mở lại khi**: route rời khỏi `/api/identity`, hoặc `identity-chung` bị gỡ hay chuyển xuống sau `auth`.

### RC-3 - CodeQL `js/missing-rate-limiting` ở `/api/pipeline/versions-oidc` (cảnh báo #247)

- **Luồng bị báo**: route kiểm token OIDC mà CodeQL không thấy bộ giới hạn lượt gọi.
- **Vì sao chấp nhận**: báo nhầm. `versionsLimit` (`@tsumind/ratelimit`, 30 lượt/phút/IP) đứng trước bước kiểm token;
  `versionsOidcRateLimit.test.ts` chứng minh quá trần thì trả 429 và không kiểm token. CodeQL chỉ nhận `express-rate-limit`.
- **Mở lại khi**: `versionsLimit` bị gỡ khỏi route hay chuyển xuống sau `checkRaiseOidc`.

### RC-3 - Rà sâu định kỳ thiếu `tsuguard` trên máy Linux

- **Vi phạm**: `gh-ra-quet.sh --sau` báo "chưa đủ công cụ (tsuguard=-)".
- **Vì sao chấp nhận**: bản phát hành duy nhất (`v26.12.2401`) chỉ có tệp cài Windows, không có gì để cài trên Linux. `gitleaks` vẫn quét
  toàn lịch sử (0 phát hiện, 25/12/2026).
- **Mở lại khi**: `tsuguard` có tệp cho Linux, hoặc `gitleaks` có phát hiện.

### Không dismiss

- **Scorecard `Branch-Protection`** (#107): quy trình, không sửa được bằng mã ở repo; ruleset do phiên điều phối áp theo
  ADR-0011 bộ quy ước (1 người duyệt, 0 bypass). Để mở tới khi ruleset được áp.
