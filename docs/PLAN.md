# PLAN - repo `tsumind` (website `tsumind.com`)

Kế hoạch theo Phase (`.standards/docs/AGENT_PROTOCOL.md` mục 4.2). Hàng đợi việc ngắn hạn vẫn ở `logs/STATE.md` và phiếu
`logs/handover/`; tệp này giữ các Phase dài và điều kiện mở khoá.

## Phase TD-NGUNG - Ngừng tài khoản của TsuDisk và Sound Db (phiếu XD-0017, HD-0273, 25/12/2026)

- [x] Thông báo ở `/privacy` và trang Ứng dụng kết nối (`lib/retiredApps.ts`); mã khoá đăng nhập và xoá dữ liệu theo ngày (`retiredClients.ts`)
- [x] (25/12/2026, `deploy-2026.12.25.6`) Deploy, thông báo hiện ở `/privacy`
- [ ] ⏰ 25/01/2027 (giữ ngày: đã công bố ở `/privacy`, máy chủ xoá dữ liệu không lấy lại được): đo `/oidc/auth` với `client_id=tsudisk` và `sounddb` đều trả `invalid_client`, nhật ký quản trị có `oauth_client.retire`; rồi gỡ hai dòng thông báo, đóng XD-0017 và HD-0273

## Phase SKY1 - Nền thiên hà cho `tsumind.com` (chủ dự án quyết 25/12/2026, ADR-0007) - XONG 25/12/2026

- [x] `lib/galaxy.ts` + `components/SkyBackdrop.tsx`: thiên hà xoay, tinh vân, sao chớp, sao xẹt, sao chổi, vụ nổ sao; hai chế độ màu; bụi sao theo con trỏ ở vùng trống; giảm chuyển động thì đứng yên
- [x] (#826, `deploy-2026.12.25.12`) Deploy, đo trang thật: phản hồi chạm có nền và không nền như nhau (112-152 so với 96-192 ms)

## Kế hoạch huy hiệu

Theo `.standards/docs/CERTIFICATION.md` mục 2 (phiếu HH1). Repo này là website, không phát hành tệp cài.

| Mã      | Huy hiệu                 | Trạng thái (đo 25/12/2026)                                                          | Hồ sơ                    | Hạn        | Người làm  |
| ------- | ------------------------ | ----------------------------------------------------------------------------------- | ------------------------ | ---------- | ---------- |
| C1      | OpenSSF Best Practices   | đạt passing (16731); nguồn trong repo đã đúng, chờ 👤 lưu bản cập nhật trên trang   | `docs/best-practices.md` | 31/01/2027 | 👤 + agent |
| C2      | OpenSSF Scorecard        | đạt 9,2 (đích >= 7)                                                                 | `docs/THREAT_MODEL.md`   | -          | agent      |
| C3      | Chữ ký bản phát hành     | không áp dụng: repo không có Release                                                | -                        | -          | -          |
| C4 - C8 | Cửa hàng và tệp cài      | không áp dụng: website, không phải ứng dụng                                         | -                        | -          | -          |
| C9      | Search Console, Bing     | `robots.txt` có dòng `Sitemap`; chưa có xác nhận đã xác minh tên miền ở hai công cụ | `robots.txt`             | 31/01/2027 | 👤 + agent |
| C10, 11 | Nhãn hiệu, quyền tác giả | không áp dụng: có phí (nguyên tắc chi phí 0)                                        | -                        | -          | -          |

## Phase 20261202-NB1R - Đường mạng của website chính - XONG 25/12/2026

- [x] Kiểm kê đường mạng: `docs/adr/0010-duong-mang-cua-website-chinh.md`
- [x] Siết CSP `tsumind.com` (bỏ Cloudflare Insights, `connect-src` hết `https:` trần) + test
- [x] (24/12/2026, `deploy-2026.12.24.12`) Deploy `tsumind.com`; header CSP mới ở 5 trang, Turnstile hiện ở báo cáo nội dung và `/hop-tac`, 0 lỗi CSP
- [x] 👤 Duyệt ADR-0010 (24/12/2026)
- [x] `/privacy` nêu tên từng bên xử lý dữ liệu (chủ dự án giao agent chọn 24/12/2026; chọn nêu tên)
- [x] (25/12/2026, `deploy-2026.12.25.1`) Deploy `tsumind.com`, đo `/privacy#ben-xu-ly` đủ tên các bên
- [x] (25/12/2026, #806) `XD-0094`: bộ quy ước có loại `hub-web`, `network-egress.json` đã tạo, cổng 5f đạt
- [x] (25/12/2026, `contact.tsumind.com` đã 200) Bỏ `tsudev.com` khỏi `update_hosts`, thẻ TsuContact trỏ `contact.tsumind.com`

## Phase BLOG-GO - Gỡ Blog, gộp Tài liệu, đóng đăng ký mật khẩu (chủ dự án quyết 24/12/2026) - XONG 24/12/2026

- [x] Gỡ `/blog`, `/docs`, `/search`; phần còn giá trị gộp vào `/install` "Hướng dẫn cài đặt" (cảnh báo Windows, Android, tự kiểm tệp).
      Địa chỉ cũ chuyển hướng 308 vô thời hạn. Dữ liệu trong DB GIỮ NGUYÊN
- [x] `/feed.xml` thành feed bản phát hành; cổng đếm nội dung (script và Worker cron) đo URL dự án/hồ sơ trong sitemap và `/team`
- [x] (24/12/2026, `deploy-2026.12.24.1`) Sau khi deploy website: `npm run cron:deploy` (bản cron cũ đo `/blog`, `/docs`, `/api/search` nên sẽ báo động sai)
- [x] `lib/reportFilters.ts` (#779), chuẩn mực đăng bài ở `/rules` và hai script nội dung (#780)
- [x] Console: gỡ khu soạn bài, tài liệu, chuyên mục, duyệt bài và lượt xem bài (`lib/luotXem.ts`, `pages/api/views.ts`, cron gộp lượt xem)
- [x] Backend: gỡ endpoint không còn ai gọi (`/api/author/*`, `/api/admin/posts|categories|content`, `/api/internal/post-views`, `/api/posts`,
      `/api/docs`). Bảng dữ liệu GIỮ NGUYÊN
- [x] (24/12/2026) Gỡ cả `storage-service`: không giao diện nào còn gọi. Bảng `FileObject` GIỮ NGUYÊN
- [x] (24/12/2026, chủ dự án xoá) D1 `tsudev-luot-xem` (0 dòng). Secret `POST_VIEWS_TOKEN` đã gỡ ở Render và Worker cron
- [x] (24/12/2026: chủ dự án đăng nhập thật bằng Google, GitHub và mật khẩu quản trị đều được) `id.`: đóng đăng ký bằng mật khẩu (#776), mật khẩu chỉ còn cho OWNER
- [x] `id.`: thông báo riêng khi tài khoản quá hạn vừa bị xoá (`account_deleted`); nay hiện nhầm "email đã có tài khoản đăng nhập bằng cách khác"
- [x] `id.`: dọn tài khoản quá hạn xoá, đi nhờ lượt đăng nhập, tối đa một lần mỗi giờ (`accountPurge.ts`). Trước chỉ xoá khi người đó đăng nhập lại, trong khi `/privacy` hứa xoá vĩnh viễn khi hết hạn
- [x] `/privacy`: nói rõ bài viết và tệp tác giả còn được lưu, ảnh còn mở được bằng liên kết trực tiếp (#780)
- [x] (24/12/2026) Gỡ miền `media.tsumind.com`, xoá `S3_MEDIA_*` và `POST_VIEWS_TOKEN` ở Render (`xoay-bi-mat.sh --don-chet`), backend dựng lại chạy được
- [x] (24/12/2026, chủ dự án xoá) Bucket `tsumind-media` (0 tệp)
- [x] (24/12/2026, chủ dự án xoá) Khoá S3 hẹp của bucket đó
- [x] `CLAUDE.md`: bỏ các dòng nhắc Blog, Tài liệu, `storage-service`, `requireRole()`
- [x] (24/12/2026, #787, `deploy-2026.12.24.6`) `id.`: tài khoản do OWNER cấp có hạn nhận 7 ngày và thư báo OWNER khi có người nhận

## Phase WEB-1 - TsuLich 26.12.2305 và Tsu 2015 (phiếu WEB-0047, WEB-0048, nhận 24/12/2026)

- [x] Danh bạ: TsuLich có Android và nút tải `/tai-ve`; thêm Tsu 2015; `/apps/tsulich` chuyển hướng về `/apps/lich`
- [x] (24/12/2026, `deploy-2026.12.24.2`) Đo `/apps/lich`, `/apps/tsulich`, `/apps/tsu2015`, `/hop-tac/tsu2015`; đóng WEB-0047, WEB-0048
- [x] Thẻ app chỉ chạy trên trình duyệt (Tsu 2015) không còn nút "Thêm vào lệnh cài" (đo production 24/12/2026)
- [x] (24/12/2026, chủ dự án quyết) Tsu 2015 độc lập, sửa rồi deploy thẳng: không duyệt lưu bút, không sổ website ở `console.`
- [x] (24/12/2026, không làm) Token màu riêng cho `tsu2015`: chủ dự án quyết sản phẩm KHÔNG cần màu độc quyền; màu, bố cục, giao diện website được dùng chung. Đã chuyển phiên bộ quy ước nới luật "bố cục website phải khác"

## Phase HT1 - Trang hợp tác, gỡ ủng hộ + GitHub khỏi website, trang chủ (chủ dự án yêu cầu 23/12/2026)

- [x] `/hop-tac` và `/hop-tac/<id>` cho MỌI ứng dụng, trò chơi trong danh bạ: giới thiệu, nền tảng, nội dung hợp tác, cách làm việc, biểu mẫu. Nút
      "Liên hệ hợp tác" cạnh "Website" (trò chơi: cạnh "Chơi ngay") trên thẻ và trang chi tiết. Thêm sản phẩm vào danh bạ là có trang, không khai thêm.
- [x] Biểu mẫu gửi thành một email tới hộp thư liên hệ (`POST /api/identity/partner-inquiry`), không lưu DB. Trần 10 lượt/giờ mỗi người và 30
      thư/ngày toàn site: dùng chung hạn mức với thư xác minh và đặt lại mật khẩu
- [x] Gỡ trang ủng hộ, QR, chân trang "Đồng hành", FUNDING.yml; `/ung-ho` về trang chủ (giữ vô thời hạn: app đã cài còn mở). `noPro.test.ts` canh
- [x] Gỡ nút "Tải ứng dụng" ở header, nhãn "Độc lập/Cộng đồng" cùng danh sách người đóng góp, chữ giới thiệu GitHub
- [x] Trang chủ: mỗi lượt cuộn xuống đều giữ hàng sản phẩm đầu (trước chỉ lượt đầu); khối tác giả có ảnh đại diện và linh vật đã tách nền
- [x] Lên production 23/12/2026 (#770, `deploy-2026.12.23.12`, cả `id.` và `console.`): 20/20 trang hợp tác 200, cuộn lặp 5 lượt đều giữ hàng thẻ
- [x] Xoá 392 tệp ảnh và danh sách người đóng góp không còn dùng: hai PR, vì công cụ duyệt giới hạn 300 tệp mỗi PR
- [x] (24/12/2026, chủ dự án thử: thư tới) 👤 Gửi thử một đề nghị thật ở `/hop-tac` rồi xem thư tới `contact@tsumind.com` (agent không qua Turnstile thay người dùng)
- [x] (HUỶ 24/12/2026: các trang Tài liệu đã gỡ, Phase BLOG-GO) Nội dung DB còn chữ cũ ở hai tài liệu
- [ ] 👤 Đăng nhập bằng GitHub ở `id.` còn giữ: gỡ ngay sẽ khoá người chỉ liên kết GitHub, và điều kiện bật hồ sơ công khai dựa vào nó. Muốn gỡ thì: đếm
      tài khoản không có mật khẩu/passkey/Google, báo họ thêm cách đăng nhập, tắt nút, rồi mới bỏ mã và mục tương ứng ở `/privacy`
- [ ] Lớp máy còn dùng GitHub, người dùng không thấy: updater, đích của `/git/<kho>`, manifest winget. Chỉ đổi khi có nơi chứa thay thế

## Phase TK1 - Đổi tài khoản làm việc `tsumind-tsudev` thành `tsumind-dev`, giữ chỗ tên cũ (chủ dự án quyết 23/12/2026, ưu tiên)

Quyết định kèm theo: GIỮ thương hiệu TsuMIND, `tsumind.com`, `com.tsumind.*`, winget `tsumind.*`, Org `tsumind-org`. Tên người dùng
`tsumind` trên GitHub là của người khác ⇒ KHÔNG BAO GIỜ dùng `tsumind/...` làm chủ GitHub (vd. `brew install tsumind/tap/x`).

Đo 23/12/2026: commit của hệ ký bằng danh tính `nguyentrangtinhsu` nên đổi tên KHÔNG làm mất nhãn Verified. Quyền trong Org/repo và người
duyệt Environment (5 repo) gắn theo ID tài khoản nên đi theo tên mới. Đứt thật sự: so sánh tên trong `duyet-pr.py`/`duyet-moi-truong.py`, `CODEOWNERS` của `qlld`, liên kết `@tsumind-tsudev`. <!-- TMNC-EXCEPTION: tên tài khoản GitHub cũ -->

- [x] **Bước 1 - Công cụ duyệt PR đọc tên từ một chỗ** (bộ quy ước, v13.126.1): dòng vai trò `agent` trong `tai-khoan-may.tsv`, tách cột login
      GitHub khỏi nhãn cục bộ của `gh`. MUST NOT thêm `tsumind-dev` vào danh sách tài khoản, CODEOWNERS hay script nào TRƯỚC khi đã sở hữu tên:
      tên đang trống, ai cũng đăng ký được và sẽ được coi là người của hệ. Cài công cụ mới lên máy và duyệt thử một PR TRƯỚC bước 3.
- [x] **Bước 2 - Giữ chỗ `tsudev-org`** (23/12/2026, 21 chuyển hướng cũ đo trước/sau giống hệt): Org Free TRỐNG, không repo nào (repo trùng tên cũ sẽ chặn chuyển hướng). Org không có chế độ
      Private: tên luôn tra được, chỉ thành viên là ẩn được. KHÔNG xoá Org này.
- [x] **Bước 3 - Đổi tên** 👤 (GitHub không có API; cần mật khẩu + 2 lớp): Settings › Account › Change username ⇒ `tsumind-dev`. Chỉ làm khi
      bước 1 xong và không có PR nào đang chờ `duyet-pr.py`.
- [x] **Bước 4 - Trong cùng phiên**: sửa cột login của dòng `agent` thành `tsumind-dev` (nhãn `gh` giữ nguyên, tên cũ mất vai trò agent), chạy lại
      `duyet-pr.py` trên một PR thật. Đạt thì tạo Org trống `tsumind-tsudev` để giữ tên cũ (xong 23/12/2026, chuyển hướng tên cũ còn nguyên)
- [x] (24/12/2026) **Bước 5 - Đo**: `tsumind-dev` mở, đẩy nhánh và gộp #788, #789 với lượt duyệt của `nguyentrangtinhsu`; lượt Environment của
      `tsutramon` (51528222497) được duyệt; 5 PR ở `microsoft/winget-pkgs` còn mở và đứng tên mới, tên cũ không còn PR nào
- [x] (24/12/2026, đo trên nhánh mặc định: cả 6 repo đã có `tsumind-dev`) **Bước 6 - Cập nhật repo con**: `CODEOWNERS` của `qlld`; THÊM `tsumind-dev` vào danh sách "tài khoản của hệ" (tsumind, tsufiles, lotus-share,
      tsutmylink, tsutramon), giữ tên cũ để nhận ra dữ liệu cũ

Quay lui: đổi lại tên cũ được chừng nào chưa ai chiếm nó, nên Org giữ chỗ ở bước 4 chỉ tạo sau khi `duyet-pr.py` đạt.

### TK1-b - Lệnh cài thống nhất

Một mẫu cho mọi app: Windows `irm https://tsumind.com/win/<gói> | iex`, Linux `curl -fsSL https://tsumind.com/linux/<gói> | sh`; nhiều gói nối
`+`, xem danh sách bằng `list`. Địa chỉ ngắn chỉ gọi `install.ps1`/`install.sh` đã công bố SHA-256.

- [x] Địa chỉ ngắn, `/install`, `/apps`, thẻ app, bài `/docs`; Scoop qua `tsumind.com/git/scoop-bucket`; kho thêm bằng `tsudev-org` được trỏ lại
- [x] (24/12/2026) Đã deploy và đo: `install-scripts.yml` chạy tay đạt cả 5 máy (lượt 51344940120, Scoop thật trên Windows qua `tsumind.com/git/scoop-bucket`)
- [ ] Tên gói Linux `tsudev-files`, `tsudev-luyen-go-phim`, `tsudev-sound-db` đổi sang tên sản phẩm ở kho `linux-packages` (HD-0217) <!-- TMNC-EXCEPTION: tên gói đang phát hành -->

## Phase XK1 - Xoay khoá ký bản kê + toàn bộ bí mật nhóm A (phiếu XK-0001, chủ dự án uỷ quyền 05/12/2026)

Chủ dự án uỷ quyền 05/12: agent tự chọn phương án xoay khoá/bảo mật tốt nhất. Quyết định: XOAY (không ký tuyên bố bằng khoá có thể đã lộ).

- [x] Nhóm A (XK-0001 mục 3): `EDGE_SIGNING_KEY*`, `INTERNAL_*`, `NEXTAUTH_SECRET`, token cron qua `_PREV` bằng API tầng 1 (PR #498,
      `scripts/xoay-bi-mat.sh`); đo đầu-cuối + log Render sạch; `NEWSROOM_TICK_TOKEN` gỡ; tệp cũ đã huỷ (05/12)
- [x] Khoá bản kê (11/12/2026: máy chủ đã ký bằng `tsu-versions-2026b`, JWKS chỉ còn khoá mới, deploy Render `dep-dce12qafngtc73bb3lp0`; khoá cũ KHÔNG vào RETIRED; chờ bốn repo gỡ khoá cũ ở bản kế): [x] sinh `tsu-versions-2026b` [x] JWKS công bố cả hai (`VERSIONS_SIGNING_KEYS_NEXT`) [x] phiếu HD-0029 (tsucwico,
      tsutmylink, tsuguard, tsudisk) - [x] ký bằng khoá mới, GỠ khoá cũ (nghi lộ, không vào RETIRED) - làm 11/12 theo XD-0053 (chưa sản phẩm nào có người dùng thật nên hết lý do hoãn của HD-0197)
- [x] Khoá bản phát hành: [x] chủ dự án chạy `scripts/xoay-khoa-phat-hanh.sh` (05/12) ⇒ ký bằng `tsu-2026-12-97f5c9`, JWKS có cả kid cũ
      `tsu-2026-08-efdb94` (RETIRED); [x] đo Neon 05/12: `ProjectRelease` 0 dòng ⇒ không bản nào cần ký lại; [x] script thêm
      `--go-kid <kid>` (từ chối kid đang ký / còn bản ký bằng kid) [x] chủ dự án chạy `--go-kid tsu-2026-08-efdb94` 05/12
      (RETIRED xoá, deploy `dep-dc9qbq0u01pc73b0vjjg` live); [x] JWKS phát hành trên tsumind.com + tsudev.com chỉ còn `tsu-2026-12-97f5c9`
- [x] Ký `docs/key-continuity/tsumind.json` theo khuôn `v: 2` (XD-0007 ĐÓNG, bộ quy ước `13.42.0` phương án A):
      [x] sync `13.42.0` [x] `tsumind.json` v2 (2 khoá cũ `compromised_suspected`: bản kê `retiring` tới 31/12, phát hành `retired`
      05/12; khoá mới `replaces`; `trust_anchors` https + sigstore; `--nhap` đạt khuôn + vân tay) [x] workflow `ky-tuyen-bo.yml`
      (Ed25519 khoá mới + Sigstore keyless, CHỈ khoá mới) - [x] 👤 Environment `production` (chỉ `main`; duyệt: chủ dự án + `tsumind-tsudev` theo ADR-0022, 05/12) +
      secret `KC_VERSIONS_SIGNING_KEY`/`KC_RELEASE_SIGNING_KEY` [x] #503 gộp `9dcdc59` [x] chạy workflow (run 47504816553, 05/12,
      tự kiểm `--sigstore` đạt; 2 chữ ký Ed25519 khoá mới kiểm lại ở máy đạt) [x] chép artifact vào `public/.well-known/tsumind/key-continuity/` + mục `/security` [x] CI cài cosign + `keyContinuity.test.ts` chạy `--sigstore` [x] deploy `deploy-2026.12.07.1` (07/12) + đo 2 tên miền: 6 tệp 200,
      đúng Content-Type, khớp từng byte; `linux-packages.json` kiểm thoát 0; `tsumind.json` kiểm `--sigstore` ở CI main `f19388b` (cùng byte)
      [x] 11/12: ký lại sau chuyển ký (khoá bản kê cũ `retired`), run 48812646281
      [x] 12/12: KHÔNG thêm neo `pinned-in-app` (chủ đích): DISTRIBUTION_TRUST 2 điểm 5 coi nó chỉ là lời khai bổ sung, không thay được `sigstore`; thêm là phải ký lại toàn bộ tuyên bố mà không tăng độ tin cậy mật mã
- [x] Huỷ tệp khoá cũ trên máy (12/12: chủ dự án liệt kê thư mục, `khoa-ky/release-2026-12` chỉ có khoá mới, không còn tệp `2026-08` ở `~/.config/tsumind|tsudev`, `~/tsudev-backups`, `/mnt/e/tsudev-sao-luu`; XK1 ĐÓNG): [x] nhóm A (05/12) - [ ] 👤 khoá phát hành cũ `tsu-2026-08-efdb94` (agent không được liệt kê thư mục bí mật; đây là mục DUY NHẤT còn mở của XK1) - [x] khoá bản kê cũ (đã `shred` 11/12)
- [x] Nhóm B `NEON_API_KEY` (07/12): khoá cũ KHÔNG có trên máy (chỉ trong secret Worker, chỉ ghi; `tsu-kv` không có) ⇒ không tạo khoá mới bằng
      API được. [x] `scripts/xoay-neon-api-key.sh` (`--kiem`/`--dat`, token tầng 1, đo khoá mới đọc được hạn mức TRƯỚC khi đặt) [x] 👤 tạo
      khoá project-scoped `canh-site-cron-YYYYMMDD` ⇒ ghi `~/.config/tsumind/neon-tsumind-chi-doc.env` (600) [x] agent `--dat` 23:29 (đo khoá đọc được hạn mức TRƯỚC khi đặt) [x] 👤 xoá khoá Personal cũ
      [x] `so-han.py them` (xoay 90 ngày, 2027-03-07). Project đang ở org "XÃ NÚI CẤM" ⇒ chủ dự án chuyển sang org TsuMIND (Phase NEON-ORG)
- [x] Nhóm C Telegram (07/12): token bot báo động xoay (Revoke + `tsu-nhan-bi-mat`), đặt vào Worker cron qua API, tin thử tới đích
- [x] Phase sau (XK-0001 còn lại): nhóm C (OAuth GitHub/Google), `VERSIONS_RAISE_TOKEN` (CI app dùng chung) - XONG 08/12/2026, XK-0001 ĐÓNG

## Phase NEON-HM - Hạn mức compute Neon: dự báo 142/100 CU-giờ (báo động Telegram từ 06/12/2026) - XONG 17/12/2026

Nguyên nhân (đo 07-08/12, chi tiết `docs/free-tier.md` "Nguồn đánh thức thứ tư"): crawler × ISR `revalidate: 300`; 172/180 đường ISR bị
gọi là slug đã gỡ; `lib/api.ts` coi mọi 404 là lỗi (503 không cache); OpenNext KHÔNG cache `notFound`.

- [x] #527 nhịp dựng lại: danh sách 1 giờ, slug 24 giờ (deploy `deploy-2026.12.08.1`)
- [x] #529 hợp đồng 404 có mã (`NOT_FOUND`) giữa content-service và BFF (deploy `.2`: slug đã gỡ 404 thay vì 503)
- [x] #530 lớp bọc Worker `worker.js` + `lib/slug404Cache.ts`: 404 slug 7 ngày ở Cache API; CHỈ bài hẹn giờ (`SCHEDULED`) 503. Rà độc lập
      opus 2 vòng (vòng 1 bắt lỗi "bài lưu trữ hiện mãi"). Deploy `.3` 08/12: lượt 2 vào slug đã gỡ `cf-cache-status: HIT`
- [x] Đo sớm 6 giờ (08/12 08:19): CHƯA đạt - 26 lần ngủ/5,8 giờ; crawler gọi 71 slug đã gỡ KHÁC nhau ⇒ cache 404 chỉ đỡ lượt lặp.
      Mốc Neon: `active` 123,08 giờ, `compute` 32,25 CU-giờ lúc 08:19 08/12 (kỳ từ 01/12)
- [x] #532 chỉ mục slug trong bộ nhớ content-service (`src/slugIndex.ts`): slug lạ ⇒ 404 không chạm DB. Render `live` `7ff8952`
      (`dep-dcbm2lavcj2c73fic940`, 08/12 ~09:00): slug lạ 404, slug thật 200, không log `[slugIndex]` lỗi
- [x] Đo lại sau 24 giờ (09/12 08:40 + 14:05): project nay ở org TsuMIND, kỳ tính MỚI từ 07/12 16:48 UTC (chuyển org đặt lại kỳ) ⇒
      so theo tốc độ: `active` 10,71 giờ / ~40 giờ (~6,4 giờ/ngày, ≤ 7 ĐẠT), compute 2,84 CU-giờ ⇒ dự báo cuối kỳ (01/01) 43-50/100 theo
      đúng công thức cron (`hanMuc.ts`) ⇒ ĐẠT. E57P01 KHÔNG giảm (117 cụm / 29,6 giờ ≈ 95/ngày): số lần đánh thức giữ nguyên nhưng mỗi lần
      ngắn (slug lạ không chạm DB) - chính `active` mới là thứ tính tiền. Site: `/`, `/blog`, `/docs`, `/apps` 200 đủ nội dung.
      Lưu ý đo: số liệu `GET /projects` của Neon cập nhật trễ (không tăng trong 5,5 giờ) - so mốc cách nhau ≥ 24 giờ.
- [x] #706 dựng lại theo yêu cầu: console ghi thành công ⇒ `POST /api/revalidate` của Worker `tsumind` qua service binding
      `TSUMIND_WEB`, ký HMAC `REVALIDATE_SECRET` (đặt 17/12 cho cả hai Worker). Deploy `deploy-2026.12.17.4` + console
      `d9c2b278`. Đo production: `res.revalidate` CHẠY trên OpenNext Cloudflare - `/blog` `STALE` ⇒ `HIT s-maxage=3599`
      trong 224 ms; không ký 401, đường lạ 400. Rà độc lập opus ĐẠT CÓ ĐIỀU KIỆN (đã sửa lỗi im lặng thiếu secret/binding).
      👤 còn đo ở lần ghi thật đầu tiên: chặng console ⇒ binding (`/blog` hiện ngay) và xoá cache 404 qua binding

Nghiệm thu: dự báo cuối kỳ < 100 CU-giờ trong báo động cron; site không trống.

## Phase ABOUT - Trang giới thiệu + avatar header ở cổng `id.` (chủ dự án yêu cầu 15/12/2026)

- [x] `/gioi-thieu` (tĩnh, sitemap, chân trang, `/about` 308): danh tính, các tên gọi trước đây, mốc 01/06/2026
- [x] Avatar vỡ ở `id.tsumind.com`: bỏ ảnh GitHub/Google khỏi phiên (`lib/sessionAvatar.ts`), KHÔNG nới CSP
- [x] Phiếu `HD` cho bộ quy ước (PROJECT_STRUCTURE 2.1) + AKB
- [x] Hồ sơ `/people/tsudev`: giới thiệu mới trong DB (15/12)
- [x] Deploy `tsumind.com` (`deploy-2026.12.15.5`) + `id.` (Worker `fbd88741`), đo lại 15/12; `console.` không cần (footer riêng, không đọc ảnh phiên)
- [x] Chủ dự án xác nhận avatar ở `id.tsumind.com/settings/security` đã hiện (15/12)
- [x] Mã: chặn vĩnh viễn tên `tsudev` (`isRetiredUsername`: đăng ký, tạo tài khoản, phiên cũ), 308 `/people/tsudev`, seed/E2E dùng `tsumind`
- [x] Email công khai `contact@tsumind.com` ở chân trang + trang pháp lý (chủ dự án xác nhận nhận được thư)
- [x] Đổi `User.username` `tsudev` ⇒ `tsumind` ở Neon (#670 gộp, Render live trước) + deploy `tsumind.com` `deploy-2026.12.15.6`
- [x] `id.` đăng nhập: bước đồng ý Điều khoản / đang chuyển hướng / mã QR THAY biểu mẫu trong cùng thẻ (trước đó chèn dưới đáy thẻ);
      bỏ nút "Passkey tạo trên tsudev.com" (chỉ mời thử khoá cũ sau khi passkey thường không thành)
- [x] Chân trang + menu Hệ sinh thái ở `id.`/`console.`: logo thật của từng sản phẩm (trước vẽ ô glyph theo origin); cổng `id.` khai
      `/eco/`, `/avatars/` trong bộ lọc đường dẫn; Núi Cấm 3D sang `nuicam3d.tsumind.com`
- [x] Deploy `tsumind.com` `deploy-2026.12.15.7` + `id.` (Worker `7e2839aa`) + `console.` (Worker `8aa92560`), đo 15/12: id./login 16 logo
      `/eco/` 200, không còn ô glyph, email `contact@tsumind.com`; providers main github+google, id credentials+passkey+qr
- [x] (đo 17/12: màn Access hiện "Log in to TsuMIND console") Màn Cloudflare Access của `console.` từng là "Log in to TsuDEV console" (tên ứng dụng Access tạo 26/11, script đổi tên ở #433 mà
      chưa chạy lại) ⇒ phiếu XD-0069 gửi phiên điều phối (chủ dự án chốt 15/12); repo này sửa `cloudflare-access-console.sh`
      (giữ `destinations`, `DOMAIN` mặc định tên mới) - KHÔNG chạy lại script nguyên trạng
- [x] Email: Cloudflare Email Routing `tsumind.com` đo bằng token chỉ đọc - contact/security/abuse/privacy (chủ dự án thêm privacy
      15/12) cùng hộp thư đã xác minh; DNS SPF/DKIM (Cloudflare + Resend)/DMARC `p=reject` đủ ⇒ website dùng `@tsumind.com` (#673)
- [x] Rà chữ `tsudev` trên production (39 URL + mã các trang cần đăng nhập): nội dung DB (4 tài liệu + 1 bài, đổi 2 slug + 308), TOTP
      issuer `TsuMIND` ⇒ PR nội dung; chạy `node scripts/don-noi-dung-lac-de.js --chi-noi-dung` lên Neon SAU khi gộp + deploy (308 phải
      có trước). GIỮ có chủ đích: mã winget `tsudev.*`, gói APT `tsudev-*`, `/.well-known/tsudev/...`, muối mật mã, bucket, khoá
      localStorage, repo `tsudev-tsudev/app-la-ban` (tài khoản GitHub giữ tên), `contact.tsudev.com` (chưa có tên mới)
      ⇒ XONG 15/12: #673 + #674 gộp, `deploy-2026.12.15.8`, `--chi-noi-dung` lên Neon (đổi 2 slug, 5 bài); quét lại chỉ còn định danh
      giữ có chủ đích + `/gioi-thieu`, `/security`. Chủ dự án quyết đổi CẢ định danh gói (chưa có người dùng) ⇒ phiếu HD-0217 gửi điều phối
- [x] HD-0217 (phần làm được 15/12): bộ quy ước v13.98.0, `check-ma-goi.py` ĐẠT - mã winget/APT `tsudev` còn thật gom về hằng/trường có
      `TMNC-EXCEPTION` (hạn 31/01/2027), ảnh minh hoạ trang chủ lấy mã winget từ `ecosystem.ts`
- [ ] HD-0217 còn: đổi `winget`/`pkg` trong `ecosystem.ts` + `install.ps1`
      khi kênh `tsumind.*` có thật (phiếu `WEB` từng sản phẩm; hạn ngoại lệ 31/01/2027); bí danh thư console `tsudev.com` ⇒ `tsumind.com`
      (cần `CF_ZONE_ID`/token zone tsumind trên Render + chuyển quy tắc định tuyến đang có - việc riêng, 👤 trong STATE);
      `pkgCatalog.generated.ts` (tệp sinh, theo kho gói) + `.github/workflows/install-scripts.yml` (gọi thẳng `tsudev-luyen-go-phim`).
      (`metadata.json` XONG 16/12: dựng lại từ trạng thái thật, `--check` khớp.) Cổng CHƯA canh hạn ngoại lệ (LO-0043 gửi bộ quy ước) ⇒ dòng ⏰ HD-0217 trong STATE
- [x] (XONG, phiếu ĐÃ XỬ LÝ; cổng `check-lien-ket-github.py` đạt 25/12/2026) HD-0220 (chủ dự án 16/12/2026): gỡ mọi liên kết/nút tới repo và Org GitHub khỏi website, repo giữ Public. Chờ phiếu con của bộ quy ước
      (đổi chiều PRODUCT_POLICY 3.7.7, chốt đường thay cho nút Tải về + nghĩa vụ mã nguồn AGPL/GPL); kiểm kê tệp ở mục 5 của phiếu
- [ ] 👤 Nội dung "Kỹ năng và kinh nghiệm" (đang "Chờ cập nhật"); xác nhận `privacy@`, `abuse@`, `security@tsumind.com` nhận được thư

Nghiệm thu: `/gioi-thieu` 200; phiên không còn `image`; header `id.` hiện avatar tự host.

## Phase NEON-ORG - Chuyển project Neon sang org TsuMIND ✅ XONG 08/12/2026

- [x] Project (tên hiển thị nay là `tsumind`, id `empty-moon-27084568` không đổi) ở org TsuMIND `org-small-smoke-07629388`, không còn ở
      "XÃ NÚI CẤM" (org đó chỉ còn project khác, `MUST NOT` tạo khoá ở đó). Khoá cron xoay cùng ngày (phiếu `XK-0001`). Đo lại 23/12/2026
      bằng API.
- [ ] 👤 MFA bắt buộc cho org Neon TsuMIND (chưa có xác nhận)

## Phase TM11 - `tsudev.com` ⇒ `tsumind.com` 301 toàn site (chủ dự án uỷ quyền 05/12/2026)

- [x] Kiểm kê nơi gọi tên cũ: OAuth callback (Google/GitHub), passkey rpID + Related Origin Requests, OIDC issuer/redirect của app
      (sounddb, qulythuchi...), JWKS/bản kê app ghim, `install.*`, Turnstile, Access - chuyển sang tên mới + đo 200 TRƯỚC - [x] 05/12: đo 24h lưu lượng nhóm miễn (Analytics) + quét mã các repo; `tsumind.com` đã phục vụ đủ, khác duy nhất `issuer` OIDC
- [x] Phiếu `HD-0027` (05/12) cho qulythuchi, sound-db, tsucwico, tsuswico, tsusync, tsutramon - chờ họ phát hành bản gọi tên mới
      (05/12 tối: phiếu con sound-db bị sót ở lần gửi đầu ⇒ đã gửi bù; 6/6 phiếu con còn MỞ, chưa repo nào chuyển xong)
      17/12 quét `origin/main` 6 repo (trừ `*.md`, `logs/`): qulythuchi, tsuswico 0 chỗ gọi tên cũ; còn 4 - `issuer`
      `https://tsudev.com/oidc` ở `sound-db` (`services/sync-api/wrangler.jsonc`) và `tsusync` (`worker/wrangler.jsonc`, kèm
      `/api/rp/entitlements/status`) - chờ TM5 "issuer theo host"; `tsucwico` ghim bản kê `tsudev.com/.well-known/tsudev/versions.json`
      (`cwico-core/src/integrity/mod.rs`); `tsutramon` chỉ trong `tools/check_urls.py`. Bản ĐÃ CÀI vẫn gọi tên cũ ⇒ giữ miễn trừ
- [ ] ⛔ CHƯA bật 301 cho `tsudev.com/oidc/*` và `/api/me/entitlements` (phiên tsutramon báo 24/12/2026): TsuTramon v26.12.2402 thôi gọi, nhưng bản
      26.12.0101 trở về trước còn gọi và Windows 32-bit dừng ở 0101. Chỉ bật khi lưu lượng đo được về 0
- Đo 7 ngày tới 27/12/2026 (Cloudflare Analytics, tên miền cũ): `/oidc/.well-known/openid-configuration` 28 lượt 200, có ứng dụng Dart và một máy chủ không ghi
  User-Agent; `/oidc/jwks` 3; bản kê phiên bản 5. Chưa về 0 nên GIỮ. `/install.*` chỉ còn bot, nhưng là tệp tĩnh Cloudflare trả trước `proxy.ts`: gỡ khỏi
  danh sách không đổi gì ở production, muốn 301 phải đặt quy tắc ở zone tên miền cũ
- [ ] Bỏ `LEGACY_EXEMPT` dần theo nhóm khi bên gọi đã chuyển; cuối cùng 301 giữ đường dẫn cho mọi đường TRỪ
      `/.well-known/webauthn` (05/12: passkey rpID `tsudev.com` chỉ dùng được trên tên mới nhờ Related Origin Requests - trình duyệt tải
      tệp này tại CHÍNH rpID cũ; giữ 200 tới khi mọi passkey cũ đã đăng ký lại, đo bằng truy vấn đếm passkey theo rpID)
- [x] OAuth GitHub/Google: callback `https://tsumind.com/api/auth/callback/{github,google}` đã đăng ký (GitHub thử 03/12, Google có lượt đăng nhập thật 25/12/2026)
- [ ] KHÔNG chuyển hướng `pkg.tsudev.com` (apt/dnf đã cài - WEB-0005); giữ đăng ký tên miền `tsudev.com` vĩnh viễn <!-- TMNC-EXCEPTION: tên miền cũ giữ vĩnh viễn -->
- [ ] Hết `TMNC-EXCEPTION` tạm tới TM11: gỡ dòng tương ứng trong `allowlist-legacy.txt`

## Phase DP-0005 - Tuyên bố liên tục khoá ký: nơi công bố + cổng CI (phiếu `20261204_DP-0005.tsudev`, hạn 18/12/2026) - XONG 17/12/2026

- [x] Sync bộ quy ước `13.37.0` (05/12)
- [x] Thư mục tĩnh `/.well-known/tsumind/key-continuity/` (`_headers`, `.prettierignore` giữ nguyên byte)
- [x] Cổng: `apps/frontend-main/test/keyContinuity.test.ts` chạy `kiem-lien-tuc-khoa.py` cho mọi tệp + đối chiếu `/security`
- [x] `/security`: mục tuyên bố theo sản phẩm; kho gói Linux (WEB-0006) lên đầu tiên
- [x] `tsumind.json` - đã xoay (XK1), ký + công bố (deploy 07/12/2026) theo mục "Ký `docs/key-continuity/tsumind.json`" của Phase XK1
- [x] Phần có hạn 18/12 nghiệm thu 17/12 (3 tuyên bố, cả hai tên miền, trùng byte repo); sản phẩm còn lại tới qua phiếu `WEB` riêng (việc thường trực, không giữ Phase mở)

Nghiệm thu: sau deploy, `curl -I` cả hai tên miền trả 200 + đúng Content-Type; `kiem-lien-tuc-khoa.py` thoát 0 trên tệp tải về.

## Phase DP-0002 - Định danh tiếng Anh: sync bộ quy ước `13.20.0` + team `maintainers` (phiếu `20261204_DP-0002.tsumind`, NAMING_CONVENTION 20) - XONG 04/12/2026

- [x] Sync `13.15.0` ⇒ `13.20.0` (gộp `13.16.0` TM12), `scripts/sync-standards.sh` theo bản trung tâm; tokens + màu nhấn sinh lại không lệch; cổng ĐẠT 15 lưu ý
- [x] CODEOWNERS `@tsumind-org/chu-so-huu` ⇒ `@tsumind-org/maintainers` + `doi_ten_duoc_phep` trong `config/ban-quyen.json` (nhánh `chore/dp-0002-codeowners-maintainers`, chủ dự án duyệt)
- [x] 👤 Đổi tên ruleset `main - bảo vệ nhánh chính` (id 27323681) ⇒ `main-protection` (chủ dự án chạy 04/12, luật không đổi)
- [x] Sau gộp (#485 `1a5eb1e`, #486 `12ed629`): `codeowners/errors` = 0 trên `main`

Nghiệm thu: phiếu DP-0002 mục 2.

## Phase HD9B - Trường `recent` trong bản kê phiên bản (phiếu `20261203-HD9B`, APP_INTEGRITY v2.1.0 mục 2.6) - XONG 03/12/2026

- [x] Kiểm app đã phát hành có cổng KHÔNG từ chối trường lạ (TRƯỚC khi ký bản kê có `recent`): tsudisk `26.11.2702`
      (`JsonDocument` + `TryGetProperty`) bỏ qua; tsucwico `26.11.1901` chưa có cổng; tsutmylink chưa phát hành, đã đọc `recent`
- [x] Bảng lịch sử `AppVersionHistory` (sản phẩm, kênh, phiên bản đã đo tải được) + migration điền từ `AppVersionChannel`
- [x] Mỗi lần nâng (`nangPhienBan`) ghi lịch sử trong cùng giao dịch
- [x] `buildBody` phát `recent` (giảm dần, không trùng, `recent[0]` == `latest`, ≤ 10, ≤ `latest`); `kiemBanKe` kiểm ràng buộc (kể cả
      `platforms` khi có), sai ⇒ không ký
- [x] Test ràng buộc + test tích hợp nâng hai lần ⇒ `recent` hai mục
- [x] Migrate Neon TRƯỚC (sao lưu `truoc-hd9b-20261203-2247.dump.age`), gộp SAU (#482 `677f57d`); production có `recent`,
      chữ ký `tsu-versions-2026` hợp lệ; phiếu đóng

Nghiệm thu: phiếu HD9B mục 6. HD9R (favicon ghép huy hiệu) là Phase riêng sau khi sync bộ quy ước `13.14.0`.

## Phase HD9R - Huy hiệu "bản cũ" chấm than (phiếu `20261203-HD9R`, APP_INTEGRITY v2.1.0 mục 2.6) - XONG 04/12/2026 (không áp dụng)

- [x] Bộ quy ước đã có `13.15.0` (gồm `13.14.0`, DP-0001); đọc mục 2.6 + 8.1
- [x] Phần riêng repo này (bản kê có `recent`) đã làm ở HD9B (#482)
- [x] Website/PWA: `site.webmanifest` `display: standalone` nhưng KHÔNG có service worker (đo 04/12: không có `navigator.serviceWorker` trong
      `apps/` + `packages/`) ⇒ mỗi lần mở tải trang từ máy chủ, luôn là bản mới nhất ⇒ `k` = 0 luôn ⇒ không có trạng thái "bản cũ" để báo
- [x] Không có workflow phát hành sản phẩm chạy được ⇒ không cần `app-integrity.json` (mục 8.1; cổng 5e ĐẠT "không có workflow phát hành")

Nghiệm thu: phiếu HD9R mục 7 ghi kết luận. Mở lại nếu thêm service worker có đệm trang (khi đó favicon ghép + `setAppBadge` theo mục 2.6).

## Phase DP-0001 - Sổ đăng ký định danh: sync bộ quy ước `13.15.0` + dọn phiếu đóng (phiếu `20261203_DP-0001.tsumind`, ADR-0017)

- [x] `./scripts/sync-standards.sh` lên `13.15.0` (gộp luôn `13.14.0` cho HD9R); đọc ADR-0017 mục 2, `NAMING_CONVENTION.md` mục 19
      (03/12: `--check` OK, `check-standards.sh` ĐẠT 15 lưu ý; `sync-standards.sh` nâng theo bản trung tâm để chép cổng `.py`)
- [x] Cổng 5k `tsu-phieu kiem` (03/12): ĐẠT 180 phiếu, không trùng mã
- [x] `tsu-phieu don --kiem` (03/12: 13 phiếu ĐÓNG > 30 ngày, phiếu kết phiên 08/2026) ⇒ `don --xoa` + commit `logs/handover/DA-DON.tsv`
      (03/12: đã dọn 13, cổng 5k sau dọn ĐẠT 167 phiếu)
- [x] Từ 04/12: phiếu mới cấp mã bằng `tsu-phieu moi <LOAI> <chu-de> --repo <repo nhận> --tao`; Phase mới id = mã phiếu hoặc `P<n>`;
      ADR mới số từ `tsu-phieu adr-so` (ghi vào `AGENTS.md` B.1d + B.1c cho phiếu `WEB`)
- [x] Điền mục 5 "Kết quả" phiếu + nhắn phiên điều phối bộ quy ước

Hạn: sync trong 7 ngày (tới 10/12/2026). Làm SAU khi HD9B gộp.

## Phase TM7 - Đổi tên TsuDEV → TsuMIND trong mã (phiếu `20261130-TM7`)

- [x] B0 bộ quy ước `v10.7.0` (#432)
- [x] B1 kiểm kê: `check-naming` full 4245 dòng (30/11) → 2098 (01/12, sau B2 + B3)
- [x] B2 `allowlist-legacy.txt` (lịch sử + nguyên văn bộ quy ước)
- [x] B3 chuỗi hiển thị `TsuDEV` → `TsuMIND` (UI, email, README, tài liệu; giữ ADR/thiết kế lịch sử)
- [x] B5 logo/favicon/manifest/OG TsuMIND (master từ tsumind-standards `v10.7.0`)
- [x] B6 `/home/devtsuitstmy`: 0 dòng
- [x] B11 URL GitHub `tsumind-org` (#430, #432); CODEOWNERS ở #431 (chờ chủ dự án duyệt)
- [x] B4 + B8: gói `@tsumind/*`, `TSUMIND_*`, `com.tsumind.*` (#434, phiếu `20261201-TM7P`)
- [x] B7 (26/12/2026, phiếu HD-0007): `check-naming` full 844 → 0, cổng full bật trong CI (`npm run naming:check`). Dev dùng `tsumind.localhost`, DB `tsumind`, `~/.tsumind`; chỗ giữ tên cũ có `TMNC-EXCEPTION` hoặc dòng neo tệp trong `allowlist-legacy.txt`
  - [x] B7a (03/12, nhánh `chore/tm7-ten-san-pham-viet-lien`): tên sản phẩm viết liền `TsuCwico`/`TsuSwico`/`TsuContact`/`TsuTramon`/`TsuLink` (NAMING_CONVENTION 3.4, chủ dự án chốt 27/11) ⇒ `check-naming` mặc định = 0 trên tệp git theo dõi (còn 23 dòng ở 2 tệp đặc tả gốc `20261127-*.md` chưa theo dõi); CI job Lint chạy `npm run naming:check` (`NAMING_STRICT=1`, chế độ mặc định)
  - [x] B7b (04/12, nhánh `chore/tm7-b7-naming-full`): dữ liệu giả `@tsudev.local`/`tsudev.test` ⇒ `tsumind`; chữ hiển thị QrApprove, trang OWNER ⇒ TsuMIND/OWNER (dòng `© tsudev` tách PR riêng - cổng bản quyền cần chủ dự án Approve); allowlist nhóm "hợp đồng vĩnh viễn" theo NỘI DUNG (scope OIDC, GUC/hàm Postgres, khoá localStorage, Play `tsudev_pro`, `/.well-known/tsudev`, kho APT/RPM, tên hạ tầng D-07) + 2 đặc tả gốc ⇒ full 1819 → 1353. Test + lint + typecheck xanh; chưa đẩy
  - [x] B9a (04/12, #490 `10a77d6`): đo website sản phẩm - Lotus Share + 5 game khai canonical `*.tsumind.com` ⇒ `website` tên mới, tên cũ vào `oldWebsites` (thêm trường cho `EcoGame`, gói kho vẫn ghép theo homepage cũ); compass, nuicam3d (canonical cũ), sound, contact, pkg (tên mới chưa sống) GIỮ. Nội dung tài liệu hệ sinh thái (`scripts/noi-dung-he-sinh-thai.js`, chưa áp lên production) đổi chữ TsuMIND + URL mới; bài blog 12/11 giữ nguyên văn. Full 1358 → 1340. Chưa làm (việc riêng): `packages/brand/build-eco-icons.js` (tệp thương hiệu), `scripts/he-sinh-thai/metadata.json` (khoá tên repo cũ, `--apply` ghi lên org)
  - [x] B9b (04/12, nhánh `chore/tm7-b9-ten-mien`): chữ/chú thích "website là tsudev.com" ⇒ `tsumind.com` (~100 tệp mã, test, README, .env*.example, security.txt thêm Canonical tên mới); GIỮ: chú thích sự cố lịch sử, migration ghi rpID cũ, `oidc.ts`/`passkey.ts`/`siteUrls.ts` auth-service (cầu nối), Access `console.tsudev.com`, miền thư `INTERNAL_MAIL_DOMAIN`, `ALLOWED_HOSTS` (gắn `TMNC-EXCEPTION`); email giả ⇒ `@tsumind.com`; allowlist nhóm TẠM tới TM11 (đường `legacyExempt` trên tên cũ, route Worker, tệp cầu nối) + TẠM tới TM10 (hộp thư `@tsudev.com`) ⇒ full 1340 → 1053; CORS R2 ⇒ `console.tsumind.com` (lỗi thật từ TM5b, đã áp production 04/12)
  - [x] (xong ở B7) Còn 1053 (đo 04/12): `docs/` (~280), `ecosystem.ts`/`pkgCatalog.generated.ts`/`metadata.json`/`build-eco-icons.js` (website + kho gói chưa sống tên mới - TM9), cầu nối auth-service (gắn `TMNC-EXCEPTION`), `.github/` + `data/ung-ho.json`, `release-tag.js`, `deploy-frontend.js` (tệp bảo vệ - PR riêng, chủ dự án Approve), `install.*` (B10), `trust.json` (HSTS preload/SSL Labs đo cho tên cũ - cần đo tên mới), cùng chữ `tsudev` không kèm `.com`
  - [x] (cũ) Còn 1340: tên miền `tsudev.com` (B9/TM11 ⇒ gom một chỗ + `TMNC-EXCEPTION`), tên repo cũ bất khả xâm phạm, winget `tsudev.cwico` (B10), chữ hiển thị/chú thích `tsudev` còn sót (vd. `scripts/noi-dung-he-sinh-thai.js`, `install.ps1/sh` thông báo), `.github/workflows/ci.yml:243` (tệp nhạy cảm, PR riêng)
  - [x] (cũ) Full còn 1846 dòng (03/12): frontend-main 277, auth-service 241, packages/ui 155, content 78, console 57 - phần lớn tên miền `tsudev.com`/định danh cầu nối giữ tới TM11 ⇒ gắn `TMNC-EXCEPTION` hoặc đổi theo TM7b B9

Còn giữ tên cũ, đổi khi đủ điều kiện:

- [x] (26/12/2026) `iss`/`aud` của khẳng định danh tính Worker - Render: ký tên mới từ `deploy-2026.12.26.5` (#842), `console.` đã đo sau đăng nhập; bên kiểm bỏ tên cũ
- [ ] Mã winget và tên gói APT/RPM: đổi khi kho mới có gói (HD-0217). Đo 27/12/2026: 5 PR `tsumind.*` ở winget-pkgs còn mở, APT chưa có gói tên mới
- [ ] 👤 HSTS preload cho `tsumind.com` chưa nộp (đo 26/12/2026: `unknown`; tên miền cũ đã `preloaded`). Nộp là áp cho MỌI tên miền con, khó rút lại

Nghiệm thu: phiếu TM7 mục 6.

## Phase TM5 - Issuer theo host + `id.tsumind.com` + cắt canonical B9 (phiếu TM56/UIF1B, ADR-0006)

Kế hoạch chủ dự án duyệt 01/12/2026. Mỗi Phase con một PR, làm liên tục (HD-0281).

### TM5a - backend hai issuer (hành vi đang chạy không đổi)

- [x] `siteUrls.ts`: `OIDC_ALT_MAIN_URLS`, `allMainUrls`, `idUrlFor`
- [x] `oidc.ts`: mỗi issuer một provider (chung adapter/khoá/cookie), chọn theo `X-Forwarded-Host` trong danh sách; summary trả `issuer`; finish theo `returnTo`
- [x] Quyền lợi: `iss`/`htu` theo host, `aud` RP nhận mọi tên
- [x] Passkey: rpID chính tắc cho khoá mới, kiểm nhận rpID cũ, `rp` gợi ý ở login-options, cột `rpId` (migration `20261201190000_passkey_rpid`), `legacyRp` ở list
- [x] Test: `tm5HostIssuers.test.ts`, `oidc.node.test.mjs` (discovery/JWKS/iss theo host); ADR-0006; `render.yaml` `OIDC_ALT_MAIN_URLS`
- [x] Neon migrate TRƯỚC khi gộp (dump `truoc-tm5a-20261201-1835`); CI xanh; gộp #445 `6943eb2`; Render live 19:00 01/12
- [x] Đo 01/12: `tsudev.com/oidc` discovery không đổi; Render + `X-Forwarded-Host: tsumind.com` ⇒ issuer `https://tsumind.com/oidc`, JWKS trùng

Nghiệm thu: CI xanh, hai điều đo ở trên đạt.

### TM5b - cắt canonical `tsumind.com` + cổng `id.tsumind.com` (B9)

- [x] topology `prod.domain=tsumind.com` + `legacyDomains`/`legacyExempt`; biến wrangler/.env.production/render.yaml (đảo chính tắc) + `SITE_URL`/`siteUrl()` (issuer từng tự rơi về tsudev.com)
- [x] proxy 301 host cũ (trừ `/api/`, `/oidc/`, `/.well-known/`, `install.*`); `id.tsudev.com`/`console.tsudev.com` 301
- [x] `/oidc` proxy + BFF quyền lợi chuyển host request (trong danh sách) - `lib/issuerHost.ts`
- [x] Đồng ý cho issuer cũ: khẳng định HMAC 60s + GET tới `tsudev.com/oidc/interaction/<uid>/confirm`
- [x] `/.well-known/webauthn` (ROR); login lối phụ passkey cũ; badge `legacyRp` ở Bảo mật
- [x] Kèm phiếu TM10M: `MAIL_FROM`/`MAIL_REPLY_TO` `@tsumind.com` trong render.yaml + mặc định mailer
- [x] XK2 4.1: xoay `NEXTAUTH_SECRET` (Worker main/id/console) + `INTERNAL_IDENTITY_SECRET` (Worker + 👤 Render) trong CÙNG lần deploy (03/12)
- [x] Deploy (Render → main/id/console) 03/12: #457 `1101113`, Worker `9991ab07`/`a9056bf7`/`a30d8b3f`
- [x] (03/12/2026, xem TM5C) 👤 đổi callback GitHub sang `https://tsumind.com/api/auth/callback/github`
- [x] Đo điều 1-2 UIF1B + 301/miễn trừ/ROR/providers (03/12) ⇒ "issuer theo host: BẬT" ghi UIF1B mục 3
- [x] (03/12/2026, xem TM5C: đạt cả hai issuer) 👤 Đo điều 3 (PKCE thật trên `tsumind.com` + luồng issuer cũ qua khẳng định HMAC) ⇒ "issuer theo host: BẬT" vào UIF1 4.2, nhắn `tsumind-ui-flutter` + `tsutramon` (đã hỏi 02/12: refresh token issuer cũ, URL JWKS/entitlements mới, hạn scope `tsudev.*`)

### TM5C - việc còn lại sau TM5b (phiếu `20261203-TM5C`, làm trước NN1)

- [x] GitHub callback ⇒ `https://tsumind.com/api/auth/callback/github` (👤 bấm, chủ dự án thử đăng nhập GitHub) - XONG 03/12
- [x] Đo điều 3 UIF1B: `scripts/tm5b/do-pkce.mjs` (agent viết) + 👤 đăng nhập một lần; cả issuer mới và issuer cũ (khẳng định HMAC) - ĐẠT cả hai 03/12, UIF1B ĐÓNG
  - [x] Lỗi phát hiện khi đo: trang đồng ý ở cổng `id.` trả 403 `origin` (meta `no-referrer` ⇒ `Origin: null`) - sửa `strict-origin` + test, deploy Worker id (#460)
  - [x] Lỗi 2: `form-action` của cổng chặn chặng tới `redirect_uri` ⇒ trang chuyển tiếp 200 ở host chính (`lib/oidcResume.ts`), deploy Worker main (#463, `8afa5dc6`)
- [x] Đóng XK2: `kid` phát hành KHAC (4.4); `TOTP_ENCRYPTION_KEY` production không giải được bằng khoá dev cũ (0/2) ⇒ GIỮ, phiếu ĐÓNG (4.5, 03/12)
- [x] GI1T: noleak-inspect + gitleaks, 👤 xem tệp, đổi tên `scripts/console-env-sync.sh` + PR - XONG 03/12
- [x] TMP1: liệt kê tên, xoá thư mục tạm cũ (giữ nếu có dump/backup) - XONG 03/12, không có dump
- [x] Deploy `canh-site-cron` (`SITE_URL=https://tsumind.com`) - XONG 03/12, version `84b71d9b`, `/dem` 200

## Hàng đợi phiếu 02/12/2026 (xếp 03/12)

| Phiếu    | Việc còn lại                                                                                                                                                                                           | Khi nào                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- |
| TM10M    | XONG cùng TM5b                                                                                                                                                                                         | -                               |
| UT1      | XONG: không job macOS/iOS/Linux nào (đo 03/12); `/apps` theo ADR-0009 từ PH3                                                                                                                           | -                               |
| TMP1     | XONG 03/12 (TM5C): đã xoá ~146 MB, không có dump                                                                                                                                                       | bất kỳ                          |
| GI1T     | XONG 03/12: chủ dự án xem - chỉ là mã ⇒ đổi tên `scripts/console-env-sync.sh` + PR                                                                                                                     | -                               |
| NN1      | XONG 03/12: `docs/architecture.md` → `docs/ARCHITECTURE.md` (cổng 5g đòi đúng tên) + 3 mục; 3 dòng `AGENTS.md` B.1; khoảng trống ⇒ NN1b                                                                | -                               |
| TK1-ADR3 | Phase **TK2**: xếp tầng token trong `AGENTS.md` B.1, đích tầng 0 (workflow deploy CI + Environment secret 👤)                                                                                          | sau NN1                         |
| NB1R     | Phase **NB1**: kiểm kê đường mạng của website, khai `network-egress.json` (Turnstile, video nhúng, OAuth là chức năng web - E5 + ADR)                                                                  | sau TK2, trước bản phát hành kế |
| XD4R     | ĐÃ LÀM 25/12/2026 (#824), còn 👤 số 0 trơn. Sync bộ quy ước `13.5.0` ⇒ `data-product="tsudev"` → `tsumind` + test tương phản; thử Exo 2 cho tiêu đề (đo `size-adjust`); 👤 hỏi số 0 trơn riêng/toàn hệ | cùng TM7b hoặc UX3              |
| HD4R     | Gộp vào Kế hoạch huy hiệu (HH1): C4/C10/C11, `sitemap.xml`/`robots.txt`; C9 xác minh Domain `tsumind.com` (DNS TXT, 👤 Search Console)                                                                 | hạn 10/12/2026 cùng HH1         |

## Phase TK2 - Token nền tảng theo ADR-0003 (phiếu `20261202-TK1-ADR3`, 03/12/2026)

- [x] Bộ quy ước đã có ADR-0003 (`v12.1.0` ⊇ `v10.11.0`) - không cần sync thêm
- [x] Kiểm kê chỗ đọc token (grep tên tệp/biến): deploy 3 Worker, `cloudflare-access-console.sh`, `console-env-sync.sh`, `r2:cors`, Neon/Render/Resend
- [x] Xếp tầng ⇒ bảng ở `AGENTS.md` B.1; `cloudflare.env` (hạ tầng) KHÔNG dùng để deploy (test canh)
- [x] `scripts/cloudflare-token.js` + `deploy-frontend.js`: môi trường (tầng 0) → `cloudflare-tsumind-workers.env` (tầng 1) → OAuth `wrangler-tsudev`; `--kiem` chỉ đọc (token sống, account ghim, đủ quyền theo Worker); test `apps/frontend-main/test/cloudflareToken.test.ts`
- [x] Đo `--kiem` 03/12: `id`, `console` ĐẠT bằng tầng 1; `frontend-main` thiếu R2 (403) + D1 (401) ⇒ OAuth (khớp account)
- [x] 👤 Chủ dự án thêm `Workers R2 Storage: Edit` + `D1: Edit` cho token `tsumind-workers-deploy-20261202` (03/12) ⇒ `--kiem` đạt cả 3 Worker bằng tầng 1
- [x] Deploy thật `tsudev-console` bằng tầng 1 (03/12, version `c9e59f61`): `console.tsumind.com`/`console.tsudev.com` 302 về Access, `tsumind.com` 200
- [x] HT1: sổ hạn thiếu `render.env`, `neon.env`, `tsudev/resend.env` - đã gửi phiếu `20261203-HT1T` cho bộ quy ước

Nghiệm thu: `--kiem` đạt cả 3 Worker bằng tầng 1; một lần deploy thật đạt; bảng tầng ở `AGENTS.md` B.1.

## Phase TK2b - Tầng 0: deploy production qua CI - HUỶ 27/12/2026

- [x] (HUỶ: chủ dự án chọn giữ agent deploy từ máy, HD-0253) GitHub Environment `production` (chỉ nhánh `main`, required reviewer chủ dự án - dữ liệu D2) + secret `CLOUDFLARE_API_TOKEN` (token CI RIÊNG, nhóm workers + R2 + D1, hạn <= 30 ngày, ghi sổ hạn)
- [x] (HUỶ, cùng lý do) Workflow `deploy.yml` (`workflow_dispatch` + `environment: production`, action ghim SHA) gọi `scripts/deploy-frontend.js` - đường token môi trường đã có; ⛔ chạm workflow ⇒ cổng Bảo vệ bản quyền
- [x] (26/12/2026, HD-0286) Bỏ đường OAuth `wrangler-tsudev`: deploy tự lấy token `workers` từ kho qua `tsu-kv`, đủ quyền cho cả ba Worker

## Phase TK2c - Token Render/Neon sau HD7W (phiếu `20261203-HD7W`, 03/12/2026)

- [x] `AGENTS.md` B.1: `render.env` → `~/.config/tsumind/render.env`, `neon.env` → `~/.config/tsumind/neon-tsumind.env` (+ cách nạp/thử, bẫy
      `channel_binding`, xoay Neon phải sửa Render cùng lúc); script/tài liệu vận hành trong repo không còn trỏ đường cũ (grep 03/12: chỉ
      nhật ký/phiếu cũ - giữ nguyên làm lịch sử)
- [x] (đóng 26/12/2026: khoá cá nhân đã xoá 07/12, cron dùng khoá project-scoped - XK1 nhóm B) Xác nhận key Neon `20261105-api-key-neon` là secret `NEON_API_KEY` của Worker `canh-site-cron` (đối chiếu "Last used" sau một nhịp cron)
- [x] (xong ở XK1 nhóm B, 07/12) Tạo key Neon project-scoped (project của website, chỉ đọc hạn mức) tên `canh-site-cron-YYYYMMDD` ⇒ `scripts/xoay-neon-api-key.sh --dat` (XK1 nhóm B) ⇒ đo cổng
      hạn mức chạy ⇒ xoá key cũ (chuyển trước, thu hồi sau) ⇒ `so-han.py them` (xoay 90 ngày)
- [ ] Tách role Neon: `tsumind_backend` (Render) và role máy agent (migrate) thay `neondb_owner` dùng chung - tối thiểu quyền 12.4; cần
      migration quyền + 👤 sửa `DATABASE_URL` Render

Nghiệm thu: không tệp vận hành nào trỏ thư mục cấu hình tên cũ; key Neon có hạn + trong sổ hạn; backend và máy agent khác role.

## Phase NN1b - Khoảng trống ngôn ngữ mạnh 5.2 (từ NN1, 03/12/2026) - XONG 13/12/2026 (#623; CI `main` `1c9524d7` job WASM xanh)

- [x] (13/12: lõi `src/crypto.rs` forbid, `src/ffi.rs` SAFETY từng khối, `.wasm` dựng lại - môi trường tái lập đúng byte artifact cũ từ nguồn cũ) `packages/trust-crypto`: tách ba hàm FFI `unsafe extern "C"` ra mô-đun riêng, `// SAFETY:` từng khối, lõi `#![deny(unsafe_code)]` (crate có FFI nên `forbid` chỉ đặt ở mô-đun lõi); dựng lại + commit `.wasm` (job WASM so khớp)
- [x] Job WASM thêm `cargo clippy -- -D warnings` (máy chủ + wasm) + `cargo audit --deny warnings` (cargo-audit 0.23.0 `--locked`); workflow ⇒ làn C ADR-0024 (rà độc lập opus)
- [x] (13/12) `docs/THREAT_MODEL.md` (STRIDE) tổng hợp từ `docs/security-plan.md` + ADR - đúng tên chuẩn

Nghiệm thu: job WASM xanh với clippy/audit; bảng 5.2 ở `docs/ARCHITECTURE.md` hết "Khoảng trống".

## Phase UX3 - Giao diện/bố cục tsumind.com: việc còn mở (gom 03/12/2026)

Rà 03/12/2026 mọi phiếu/kế hoạch giao diện. Kế hoạch gốc ĐÃ CHỐT, không thiết kế lại: phiếu `20261119-65` (P4-P9), phiếu
`20261124-UX1` (UX1-a..g), `docs/thiet-ke/tsu-tdd-v2.md` chương 4-13 + 23. Đã xong: P1-P3 (rà quét, TDD v2.0), P4 trừ PR 4.3
(UX1-a/b/d: Studio, trình soạn, E2E), UX2-a/b/c (chống nháy, nền Sáng giấy, hoạ tiết), STD50 (bố cục `cong`), ECO1-a.
⚠️ TDD v2.0 viết TRƯỚC ADR-0005: `/settings/*` nay ở `apps/id`, admin + Studio ở `apps/console` ⇒ ánh xạ lại cột "file sẽ sửa".
Mỗi mục dưới một Phase/một PR, theo thứ tự:

- [x] **Quyết định bản sắc** - ADR-0007 (03/12/2026, chủ dự án ủy quyền agent chọn): giữ hệ token hiện tại (đen `#0A0A0A` + xanh
      lơ logo, Be Vietnam Pro, Chivo Mono, "TsuMIND"); lấy từ sổ tay phần logo/OG/favicon/giọng văn; lệch sổ tay ⇒ phiếu `XD` bộ quy ước
- [x] UX3-a = UX1-e/P5 PR 5.1-5.3 (XONG 13/12/2026): `RoleGate` + `AdminLayout` (rà lại ở `apps/console`), header mới (mega-menu Hệ sinh thái bấm-để-mở,
      `CommandPalette` Ctrl+K dùng `/api/search`, menu tài khoản), `SettingsLayout` 8 mục + `StickyBar` ở `apps/id`
  - [x] 5.1 (#516): `RoleGate` ở `_app.tsx` của `apps/console` theo bảng khu `lib/areas.ts` (`areaFor`/`gateFor`), SSR 401/403, đường
        dẫn vụn trong `Layout`, một `h1`/trang; `test/roleGate.test.ts`. `AdminLayout` riêng KHÔNG cần: console đã tách app. Rà opus: 403 ở
        `/_next/data` làm `<Link>` sang khu thiếu quyền thành tải lại cả trang (chấp nhận); 2 `h1` khi bật xem trước ở
        `PostInsights.tsx:34` + `AuthorDocs.tsx:249` (có từ trước) ⇒ đổi thành `h2` ở 5.2a
  - [x] 5.2a: `EcosystemMenu` (mega-menu bấm-để-mở, 4 nhóm `EcoCategory` + cột Trò chơi + "Cài bằng một lệnh" → `/apps#cai-bang-lenh`
        vì `/install` chưa có - UX3-c), bỏ "Trang chủ" khỏi `NAV`, `UserMenu` theo 6.4 (`@username · ROLE_LABEL`, bỏ email kể cả lùi
        tên về email, Studio AUTHOR+, Quản trị MODERATOR+ vì `/review` là khu MODERATOR), hook `useDisclosure` dùng chung, `ROLE_LABEL`
        ở `@tsumind/types`; 2 `h1` xem trước ở console ⇒ `h2`. Logo `<img>` chỉ khi cùng origin; ở `id.`/`console.` vẽ ô glyph (CSP
        `img-src 'self'`, không nới CSP). Tên nhóm là `<p>` + `aria-labelledby` (không `h2` trước `h1`). `budget:js` +1 KB (nặng nhất
        160,3/170). Test `packages/ui/test/ecosystemMenu.test.ts`. Đo thật: Sáng 1900 px, Tối 1024 px, Esc trả focus, bấm ngoài đóng,
        phiên MEMBER, cổng `id.` 0 ảnh + mọi href tuyệt đối. Tràn ngang 24 px ở `/` khổ 1024 có TỪ TRƯỚC (`reveal-from-right` của
        `HomeShowcase`) ⇒ xử lý ở 5.2b cùng `layout-390.spec.js`
  - [x] 5.2b (09/12/2026): `CommandPalette` (Ctrl/⌘+K, `/` ngoài ô nhập, combobox ARIA 1.2, 3 nhóm Ứng dụng lọc cục bộ `foldVi` ·
        Bài viết & Tài liệu `/api/search` debounce 200 ms + `AbortController`, chỉ cùng origin · Lệnh nhanh theo vai trò) nạp lười bằng
        `React.lazy` (chunk riêng 2,6 KB gzip, KHÔNG trong manifest tải ban đầu; không xuất qua barrel) thay ô tìm `xl` - nút "Tìm… Ctrl K"
        từ `md` là `<a href="/search">` thật. `/search` dùng chung `useCombobox` (sửa F-P1-07: `aria-controls` trỏ id không tồn tại, option
        chứa liên kết lồng, listbox không tên). `Drawer` + `useFocusTrap` (bẫy Tab, Esc, khoá cuộn bù thanh cuộn, trả focus) cho menu di
        động có accordion Hệ sinh thái, nút Menu `aria-expanded`/`aria-controls`, vùng chạm 44 px. Tràn ngang `/` khổ 1024 (F-P1-03):
        `overflow-x-clip` ở `HomeShowcase`. `e2e/tests/layout-390.spec.js` 8/8 (đăng ký vào project `app`; kiểm chứng ngược: bỏ bản sửa
        ⇒ đỏ 17 px - khung PHẢI thấp 480 px, khung 900 xanh cả khi lỗi còn). `budget:js` nặng nhất 162,5/170 (+~2 KB: Drawer + accordion)
  - [x] 5.3: `SettingsLayout` 8 mục + `StickyBar` + `ConfirmDialog` thay `confirm()` ở `apps/id` (ST-01..07) - tách hai PR:
    - [x] 5.3a (09/12/2026): `SettingsLayout` (`apps/id/components/`, thanh bên `nav aria-label="Cài đặt"` + `aria-current`, dấu "!" ở Bảo mật
          khi không TOTP và không passkey, gác phiên + `noindex` ở MỘT chỗ, liên kết `<a>` thường để `beforeunload` phủ được); bảng mục
          `lib/settingsNav.ts` là nguồn cho thanh bên, `/settings`, `GATE_PATHS` và `ID_PAGES` của site chính (test `settingsNav.test.ts`).
          Tách trang: Hồ sơ (công khai + xem trước thẻ tác giả, `StickyBar` - Ctrl/⌘+S, cảnh báo rời trang) · Tài khoản (email, xác minh, đổi
          email, tên đăng nhập/vai trò/ngày tạo chỉ đọc) · Bảo mật (thêm đổi mật khẩu, neo `#mat-khau`) · Phiên & thiết bị · Hoạt động ·
          Quyền riêng tư (`#xoa-tai-khoan`, xoá bắt gõ lại tên đăng nhập - MD-10) · Thông báo + Ứng dụng kết nối "Sắp có" (PR-08).
          `ConfirmDialog` + `StickyBar` vào `@tsumind/ui` (console giữ đường nhập cũ); `confirm()` hết ở `apps/id` + `EmailAliases`.
          Lệch TDD có chủ đích: `/settings` là trang danh sách mục thật (không chuyển hướng sang Hồ sơ - ST-01) vì máy chủ không biết khổ màn
          hình và "← Cài đặt" ở di động phải tới được danh sách; `EmailAliases` ở lại console (công cụ OWNER quản trị tên miền, không phải
          thuộc tính tài khoản - ST-03)
    - [x] 5.3b-1 (09/12/2026): auth-service `security/logins` (10 sự kiện `login` mới nhất của chính chủ + quốc gia + phương thức,
          DB-08) và `security/connected` + `security/connected/revoke` (`connectedApps.ts`: Grant OIDC còn hạn GỘP theo app vì
          `interactionFinish` tạo Grant mới mỗi lần đồng ý; thu hồi xoá MỌI Grant của app + token mang `grantId`, không chạm app khác/người
          khác, 404 khi không có gì, clientId rác 400, ghi `app_revoked`; ba route vào nhóm được dùng khi tạm khoá). Trang
          `/settings/sessions` có "Đăng nhập gần đây"; `/settings/connected` hết "Sắp có" (danh sách + `ConfirmDialog` thu hồi). Không
          migration. Test: `connectedApps.test.ts` 11 + `loginLabels.test.ts` 3. Đo dev (`bob`, 390 px, hai chế độ): axe 0
          critical/serious, không cuộn ngang, một `h1`; thu hồi thật ⇒ tải lại trang app đã mất
    - [x] 5.3b-2 (13/12/2026): hộp thoại ba bước bật TOTP (MD-09, `apps/id/components/TotpSetupDialog.tsx`): QR vẽ SVG tại chỗ
          (`QrSvg`, không dịch vụ ngoài) + khoá nhập tay → mã 6 chữ số (sai ở lại bước 2) → mười mã dự phòng (Chép / Tải `.txt`),
          "Xong" khoá + Escape/bấm nền không đóng tới khi tích "đã lưu"; "Tạo lại mã dự phòng" dùng lại bước cuối; mã không còn vẽ trơn
          trong trang. AD-04: auth-service `useradmin/role` BẮT BUỘC `reason` (<= 500, kiểm trước step-up, ghi `TrustAuditLog` +
          sự kiện bảo mật); console đổi vai trò qua `ConfirmDialog` có ô lý do; `window.confirm` cuối cùng ở Studio (lịch sử bài)
          ⇒ `ConfirmDialog`; test quét nguồn `apps/console/test/noBrowserDialog.test.ts` cấm `confirm/prompt/alert`. E2E
          `e2e/tests/totp-setup.spec.js` (project `app`, `alice`, 390 px × Sáng/Tối): axe 0 critical/serious trong hộp, không cuộn
          ngang, bật rồi tắt lại qua giao diện
- [x] UX3-b = P5 PR 5.4-5.6 (XONG 14/12/2026):
  - [x] 5.4 (14/12): phiên 14 ngày (SEC-02) + BFF từ chối lượt ghi khác nguồn gốc (SEC-04, `lib/sameOrigin.ts`)
  - [x] 5.5 (14/12): `smoke.spec.js` quét axe + cuộn ngang mọi route công khai, 390/1280 px, Sáng/Tối (PF-04, PF-05)
  - [x] 5.6 (14/12): chân trang (UI-07, F-P1-06, F-14): `h2.sr-only` "Liên kết chân trang" + cột `h3` (hết `heading-order`); cột Hệ sinh
        thái 11 dòng ⇒ HÀNG biểu tượng `EcoMark` 44 px (tên sản phẩm ở `sr-only` + `title`, tab mới) + "Trò chơi" + "Xem tất cả →"; lưới cột
        4 thay 5. `link-in-text-block` không còn đối tượng (đoạn mô tả không có liên kết). Test `packages/ui/test/siteFooter.test.ts`.
        Đo dev `/privacy` 1280 Tối + 390 Sáng: axe chân trang 0 vi phạm, không cuộn ngang, 12 biểu tượng, 0 ảnh hỏng. CI-05 (workflow) để P9
- [x] UX3-c = UX1-f/P6 (XONG 17/12/2026): `/apps/[slug]`, `/install`, docs 3 cột + mục lục, blog theo chuyên mục/thẻ, `/changelog`, `/security` + `security.txt`, trang lỗi
  - [x] c1 (14/12): PG-13 trang lỗi (`404`, `_error`) có ô tìm GET `/search?q=` + liên kết về (`components/ErrorHelp.tsx`), giữ 503;
        PG-14 bỏ `aria-label` trên `div` của Turnstile (`/ung-ho` `dl` đã hợp lệ - `div` bọc `dt`/`dd` đúng HTML); PG-12 `/security` +
        `security.txt` ĐÃ CÓ từ SEC2-e (Expires 24/11/2027 ⇒ nhắc gia hạn trong STATE). Test `test/errorPages.test.ts`; axe 404 0 nghiêm trọng
  - [x] c2 (14/12): PG-06 `/install` + DS-05 `CommandStrip` dùng chung. Đo dev: `/install`, `/apps` 1280 Tối + 390 Sáng axe 0
        nghiêm trọng, không cuộn ngang; bộ dựng lệnh ra đúng lệnh gộp Windows. Test `commandStrip.test.ts`, `installPage.test.ts`. Thiết kế: `packages/ui/src/components/CommandStrip.tsx` (một dòng
        lệnh: nhãn tuỳ chọn, dấu nhắc `aria-hidden`, `<code>`, nút Chép + `aria-live`) ⇒ dùng ở `InstallCommands` + `/install`;
        `pages/install.tsx` TĨNH: bộ dựng lệnh (đích `INSTALL_TARGETS` → chọn app → `installPlan`), "Một lệnh cho mọi máy"
        (install.sh/ps1), ba kênh (`CHANNELS` chuyển sang `lib/installChannels.ts`), tự kiểm (vân tay GPG, SHA-256 Get-FileHash/sha256sum).
        `/apps#cai-bang-lenh` giữ id + bản rút gọn + liên kết `/install`; `EcosystemMenu` "Cài bằng một lệnh" → `/install` (sửa test
        `ecosystemMenu.test.ts`); thêm `/install` vào sitemap. Nơi đang trỏ `#cai-bang-lenh`: `index.tsx`, `CategoryTiles.tsx`,
        `EcosystemMenu.tsx`, `e2e/tests/cms.spec.js`
  - [x] c3 (14/12, #641; phần thiếu xong ở c3b): PG-07 `/apps/[slug]` (ISR dựng trước từ `ECOSYSTEM_APPS`, slug lạ `notFoundResult`, mục neo Tổng quan ·
        Cài đặt · Phát hành · Tài liệu, JSON-LD `SoftwareApplication` qua prop `jsonLd` của `Seo` + `lib/appJsonLd.ts`, sitemap
        `/apps/<id>`, tên app trên `EcoAppCard` dẫn tới trang) + PG-05 `/apps` ghi `?q=`/`?nhom=`/`?nen-tang=` bằng `router.replace`
        nông. Test `appDetail.test.ts`, `isrPages.test.ts`; E2E smoke thêm `/apps/disk` + `/install`. Đo production: `/apps/disk` 200
        có JSON-LD, slug lạ 404
    - [x] c3b: nút "Tải về" theo nền tảng đoán từ UA (`guessInstallTarget`, không Client Hints) ở đầu `/apps/[slug]`
    - [x] c3b: tách mục "Bài viết" (lọc `/api/search?q=<tên app>`) khỏi "Tài liệu" như khung TDD 7.4
    - [x] c3b: cột bên "Cài nhanh" (CommandStrip) + "SHA-256 [Chép] · Chữ ký ✓" khi có bản phát hành niêm phong
    - [x] c3b: PG-05 `SelectCircle` có nhãn HIỆN + `aria-pressed` (`components/SelectCircle.tsx`, `EcoAppCard.tsx`)
    - [x] c3b: xem `/apps/[slug]` bằng mắt ở dev (1280 Tối + 390 Sáng, axe) - phiên 14/12 không dựng được content-service ở máy
          (`@prisma/client did not initialize` dù đã `db:generate`)
          ⇒ 14/12 tối: dựng được khi chạy content-service + next + dev-proxy NGOÀI sandbox (LES-20261203-2011); 1280 Tối +
          390 Sáng: axe 0 serious/critical, 0 cuộn ngang (bắt + sửa: `aside` thiếu `min-w-0` cuộn 506 px; `opacity-80` thiếu tương phản)
  - [x] c4 (14/12): PG-10 `components/DocsLayout.tsx` - cây chuyên mục (mọi chuyên mục, `lib/docTree.ts` dựng ở server) · thân bài
        `--measure` · mục lục dính >= 1280 px; 1024-1279 mục lục lên đầu thân bài; < 1024 cây gập vào `Drawer` (nút "Tất cả tài
        liệu"). Trước/sau trong cùng chuyên mục (`docNeighbours`). `/docs` (F-16): lưới chuyên mục 2 cột + "Cập nhật gần đây",
        nút tìm `/search?type=doc`, neo `#cm-general` cho tài liệu không chuyên mục (bản cũ gom "Khác" ⇒ breadcrumb trỏ hụt).
        content-service `/api/docs` trả thêm `updatedAt` (trước đó `/docs` không bao giờ hiện ngày). Test `docsLayout.test.ts`,
        `publicRead.test.ts`. Đo dev 1280 Tối · 1100 Sáng · 390 Sáng: axe 0 serious/critical, 0 cuộn ngang, Drawer mở/Esc đóng
  - [x] c5 (14/12): PG-08 chip chuyên mục (`components/BlogList.tsx` dùng chung, chỉ chuyên mục CÓ bài), `/blog/chuyen-muc/[slug]`
        ISR (slug sai dạng 404 trước khi gọi backend; danh sách chuyên mục lỗi ⇒ giữ bản cũ, không 404), `feed.xml?category=` (slug
        lạ ⇒ 404, không feed rỗng), sitemap; PG-09 `/blog/[slug]`: thanh tiến độ đọc CHỈ CSS (`animation-timeline: scroll()`, ẩn khi
        không hỗ trợ/`prefers-reduced-motion`), breadcrumb có chuyên mục, "Cập nhật lần cuối" khi sửa > 24 h, trước/sau cùng chuyên
        mục theo ngày (không theo thứ tự ghim), "Báo cáo nội dung" → `/rules#bao-cao` (vỏ tới P8). `lib/blogCategories.ts` + test
        `blogCategories.test.ts`. ISR `/blog/[slug]` nay 3 lượt gọi backend/lần dựng (24 h). Đo dev 1280 Tối + 390 Sáng: axe 0
        serious/critical, 0 cuộn ngang
  - [x] c6 (14/12): PG-11 `/changelog` ISR (nguồn `/api/releases` có sẵn - không đổi backend; `lib/changelog.ts` gộp các bản cùng
        phiên bản thành MỘT mục, bỏ nền tảng đã dừng ADR-0009, ngày = bản ra mắt đầu, "Đã ký Ed25519" khi mọi tệp có chữ ký; lọc
        `?app=` sống trong URL, chip chỉ app có mục), `feed.xml?type=release` (guid `release:<slug>@<bản>`, `type` lạ ⇒ 404, lỗi ⇒
        NÉM), sitemap, chân trang "Nhật ký phát hành". Test `changelog.test.ts`, `isrPages.test.ts`. Đo dev 1280 Tối + 390 Sáng:
        axe 0 serious/critical, 0 cuộn ngang, một h1
  - [x] c7 (17/12): rà nghiệm thu production bắt lỗi PG-13: slug lạ của MỌI trang ISR (`/apps|blog|docs|projects/<x>`,
        `/blog/chuyen-muc/<x>`) trả 28 byte "This page could not be found" không Content-Type - Next minimal mode (OpenNext) thiếu
        `render404` nên `notFound` rơi về chữ trần. `lib/notFoundPage.ts` bọc trong `worker.js` (TRONG lớp cache 404): 404 không
        HTML ⇒ trả trang `/404` tĩnh (có ô tìm), mã 404. Test `notFoundPage.test.ts`
- [x] UX3-d = UX1-g: Lighthouse CI LCP ≤ 2,5 s / CLS ≤ 0,1 - XONG ở ECO-f (#703)
- [x] UX3-e = UX1-c/PR 4.3: tải ảnh WebP lên R2 (SEC-05/ED-07/ED-16 trong TDD v2 mục 17.3). HẠ TẦNG XONG 17/12/2026: bucket `tsumind-media` +
      miền `media.tsumind.com` (token gốc `cloudflare-tsumind-tao-token` ⇒ token con R2 Write + DNS Write zone, sống 3 giờ, đã thu hồi). Gốc miền trả
      403 là đúng (chưa có object). CORS hiện CHỈ `https://console.tsumind.com`; Studio ở `tsumind.com` cần thêm origin đó khi làm mã.
      MÃ BACKEND XONG 17/12 (storage-service: `media.ts`, presign ảnh ≤ 5 MB ký ContentLength, `POST /api/presign/confirm` kiểm magic bytes, `ownerId`,
      `/api/files` lọc chủ, `/api/upload` ADMIN+ ≤ 10 MB) + MÃ CONSOLE XONG 18/12 (proxy `/api/storage`, `lib/imageUpload.ts`, ED-07 trong MarkdownEditor,
      `/studio/media`, CSP `media.tsumind.com`) - PR #731.
      KHOÁ + HẠ TẦNG XONG 18/12: khoá S3 hẹp (Object R/W chỉ bucket `tsumind-media`, hạn 17/03/2027) tạo bằng token gốc chủ dự án đưa qua clipboard, đã đặt
      `S3_MEDIA_*` ở Render, thử PUT/DELETE bucket media OK và bucket khác bị AccessDenied; Transform Rule `nosniff` cho `media.tsumind.com` đã thêm.
      Token gốc tạm đã thu hồi sau khi xong. Sổ hạn: khoá media 17/03/2027 (xoay trước hạn).
- [x] (HUỶ 24/12/2026) P7 quy trình duyệt bài: Blog đã gỡ (Phase BLOG-GO), không còn bài để duyệt
- [x] (24/12/2026) P8: báo cáo nội dung xong ở Phase BCND; "Tải dữ liệu của tôi" ở `id.` cài đặt, mục Quyền riêng tư (`POST /api/identity/account/export`,
      xác nhận như xoá tài khoản cộng TOTP nếu đã bật, 3 lượt/ngày, có nhật ký và thư báo); xoá tài khoản chờ 30 ngày đã có
- [x] (24/12/2026) Proxy `account/*` của `id.` và `console.` chuyển IP, quốc gia, trình duyệt thật xuống auth-service (`callerHeaders`); trước đó nhật ký ghi IP của Worker
- [x] (đo production 24/12/2026) P9: CSP nonce ở cả ba tên miền (`console.` nằm sau Access), HSTS, `security.txt`, cron canh site, axe trong E2E
- [x] Đóng phiếu cũ còn "MỞ" đã xong thực chất: `20261110-05`, `20261125-UX2` (đóng 17/12/2026: minimatch hết trong `npm audit`, bỏ Ấm đã sync; UX2-b thay bằng cổng `e2e:toc-do` LCP/CLS của ECO-f)

Nghiệm thu mỗi mục: tiêu chí ở phiếu 65 / TDD 23 + `budget:js` + axe 0 critical/serious hai chế độ + 390 px không cuộn ngang.

## Phase ECO - Thẻ app, hồ sơ tác giả, chuyển động, "Ủng hộ tính năng mới", gỡ Pro (phiếu `20261125-ECO1`; chủ dự án chốt 10/12/2026)

Quyết định 10/12/2026: **gỡ hẳn Pro** (chưa có người dùng thực tế ⇒ không di trú quyền lợi; thay PRO3), **nhãn Open giữ xanh lá**, hồ sơ
tác giả dùng **ảnh chân dung mặc định dạng avatar** (hình người, kính mờ + bóng + gradient bằng token). Yêu cầu toàn hệ đã gửi bộ quy
ước: HD-0090 (gỡ Pro, chuẩn modal Ủng hộ) + HD-0091 (modal xác nhận trước khi app mở trình duyệt). Mỗi mục một PR; nghiệm thu chung:
axe 0 critical/serious hai chế độ, 390 px không cuộn ngang, `budget:js` không tăng quá 2 KB, `prefers-reduced-motion` tắt chuyển động, CLS 0.

- [x] ECO-a0 (👤 10/12): logo app KHÔNG nền, KHÔNG chữ thừa trên thẻ trang chủ + `/apps` (vd. TsuScan đang có nền). Nguồn sự thật là
      repo sản phẩm: xin bản SVG hoặc PNG/WebP trong suốt >= 512 px qua phiếu `WEB`/`LO` tới repo đó; script `eco:logo-kiem` dò logo còn
      nền (4 góc đục alpha) + nằm trong CI. Trong lúc chờ: tách nền màu đồng nhất bằng ngưỡng + khử răng cưa ở kích thước GỐC, xuất WebP
      lossless/SVG (không phóng to, không nén mất dữ liệu). Quy tắc toàn hệ: phiếu HD-0092 (bộ quy ước)
      Xong 10/12/2026: 8 logo còn ô nền (TsuScan, TsuTramon, 6 trò chơi). TsuScan dùng dấu trong suốt repo tsuscan đã có
      (`tsuscan-mark-512.png`); 7 logo còn lại `build-eco-icons.js` mode `cut-bg` (lan vùng nền từ mép ô ở 512 px, khử nhân viền, WebP
      lossless) + bản `-light` khi > 20% nét chìm vào nền trang (đổi nét chìm sang màu nền ô gốc) ⇒ `EcoGame.logoLight`. Cổng
      `npm run eco:logo-kiem` (4 góc đục, hoặc 4 giữa cạnh đục + phủ >= 85%) chạy trong CI qua `test/ecoLogoTransparent.test.ts`.
      Phiếu con HD-0092 tới từng repo sản phẩm do điều phối gửi (HD-0115..0134) ⇒ repo có dấu trong suốt thì đổi nguồn sang URL đó
- [x] ECO-a (XONG 17/12/2026: `.tsu-wm` hình chìm trên thẻ app, thẻ nhóm, khối trang chủ; độ mờ 8%/7% qua cổng AA ở categoryPattern.test.ts): logo app làm hình chìm trên thẻ (`EcoAppCard`, `HomeShowcase`): CSS nền + lớp phủ token, không thêm `<img>` vào LCP, chữ trên
      nền đạt AA (thêm cặp vào `categoryPattern.test.ts`); thẻ nhóm "Hệ thống / Tệp & dữ liệu / Mạng & chia sẻ / Tiện ích / Trò chơi trên
      web / Cài bằng một lệnh" bỏ icon phía trên, thay hình chìm cùng kiểu - mỗi nhóm một biểu tượng riêng hợp nội dung (vẽ SVG bằng
      token). Hiệu ứng: mờ (opacity thấp) + bóng + kính mờ/gradient token, chữ luôn đạt AA (👤 nhắc lại 10/12)
- [x] ECO-b: nền toàn site hoạ tiết sắc nét màu công nghệ thay phần loang gradient còn lại, hiện dần khi cuộn; mở rộng `useScrollReveal`
      (xuất hiện từ dưới lên, vừa phải) cho thẻ/nội dung trang chủ + `/apps`
      XONG 15/12/2026 (chủ dự án uỷ quyền tự chọn): `.tsu-backdrop` = lưới chấm 1px/24px + lưới kẻ mảnh 96px màu `--primary` ≤ 16%, CỐ
      ĐỊNH theo khung nhìn, mặt nạ nhạt dần xuống dưới; bỏ quầng loang ở header/footer; `.tsu-aurora` ⇒ `.tsu-cta-pattern` (lưới chấm).
      Giữ `.tsu-quang-sang` (hoạ tiết chữ ký bộ quy ước). Đã bác: lưới kẻ dày (rối khi đọc), đường mạch SVG (nặng, lệch hai chế độ),
      hoạ tiết chuyển động theo cuộn (GPU + reduced-motion). Thẻ trang chủ + `/apps` (app + trò chơi) hiện dần TỪNG thẻ qua
      `RevealCell` (className HẰNG SỐ, bậc thang `:nth-child`) + MutationObserver trong hook cho thẻ sinh ra khi đổi bộ lọc. Bẫy đo được:
      class bậc thang theo chỉ số ⇒ đổi bộ lọc ⇒ React ghi đè `class` ⇒ mất `is-in` ⇒ thẻ kẹt opacity 0. Cổng `test/sitePattern.test.ts`;
      E2E `eco-cards.spec.js` 6/6 trên dev
- [x] ECO-g (👤 10/12; XONG 14/12/2026: phần lớn đã làm ở HD-0193 11/12 - thẻ, modal, lệnh cài, PlatformRow không nhắc nền tảng đã dừng;
      14/12 sửa chỗ sót "Android, iOS: không áp dụng" của TsuDisk ⇒ "Android" + test canh NHÃN `otherPlatforms` (bản trước chỉ canh
      `icons`). XD-0046 đã đạt: ADR-0009 mục 2a thay câu cũ ở bộ quy ước v13.79.0, HD-0151): thẻ/modal app ở `tsumind.com` + `/apps` CHỈ hiện nền tảng đang phát triển (Windows, Android); bỏ dòng "macOS / iOS /
      Linux: tạm dừng phát triển". Trạng thái tạm dừng vẫn ghi ở website RIÊNG của sản phẩm (người dùng cũ tra ở đó) - lệch ADR-0009 dòng 90
      ("Website ghi Tạm dừng phát triển") ⇒ phiếu XD-0046 sửa câu đó; `ADR0009_PAUSED` vẫn suy ra, chỉ đổi cách hiển thị
- [x] ECO-h (👤 10/12; XONG 14/12/2026: nhãn `.tsu-author-chip` chuyển sắc token đục, không icon, AA canh ở `categoryPattern.test.ts`;
      `eco:contributors` ghi thêm `public/nguoi-dong-gop/<owner>--<tên>.json` + 389 avatar WebP 48 px (~300 KB, ổn định giữa hai lần
      chụp); `ContributorsModal` qua portal, nạp lười, 24 người/trang; workflow hằng tuần `npm ci` để có `sharp`): nhãn tác giả trên thẻ - bỏ icon trong nhãn, nền kính mờ/gradient token (đạt AA); chữ 👤 CHỐT 10/12 (theo
      ADR-0021): "Độc lập" thay "Tự phát triển", "Cộng đồng · N" thay "N người đóng góp" (N = số người đóng góp, KHÔNG dùng "Self"). Bấm nhãn đóng góp ⇒ modal danh sách người đóng góp (tên, avatar, số đóng góp, liên kết GitHub) từ
      `contributors.json` mở rộng; avatar TẢI LÚC DỰNG về WebP 48 px tự host (trình duyệt không gọi GitHub - riêng tư + CSP `img-src`),
      nạp lười theo app, phân trang cho repo lớn (lotus-share ~240)
- [x] ECO-c: hồ sơ tác giả thay khối "Tải về rồi mà Windows cảnh báo?": avatar mặc định SVG tự vẽ (không ảnh ngoài), nội dung CHỈ từ
      `docs/ho-so-tac-gia.md` (ô chưa điền ⇒ ẩn, không tự thêm); hướng dẫn SmartScreen chuyển `/docs/windows-smartscreen`, liên kết cũ
      không gãy. Nội dung đã có (👤 đưa 10/12, agent điền `docs/ho-so-tac-gia.md`); mục "Chờ cập nhật" không hiện
      XONG 16/12/2026: `components/AuthorProfile.tsx` (avatar SVG tự vẽ, màu `--primary`, kính mờ + bóng `.tsu-author-avatar`) thay khối
      CTA cuối trang chủ; dữ liệu `lib/hoSoTacGia.ts` chép nguyên văn từ `docs/ho-so-tac-gia.md`, `test/hoSoTacGia.test.ts` canh từng chuỗi
      có trong tệp nguồn + không "Chờ cập nhật". Hướng dẫn SmartScreen: trang TĨNH `/docs/windows-smartscreen` (thắng `docs/[slug]`, không
      cần DB; bỏ nhắc APT/DNF theo ADR-0009), có trong sitemap, `DownloadModal` trỏ tới; khối cũ chỉ trỏ `/install` + `/docs` - cả hai vẫn
      sống nên không có liên kết gãy. axe 0 critical/serious hai chế độ, 390 px không cuộn ngang (đo dev 16/12)
- [x] (HUỶ 23/12/2026, chủ dự án bỏ mọi hình thức ủng hộ - Phase HT1) ECO-d: modal + trang `/ung-ho` "Ủng hộ tính năng mới" (`?app=<slug>` ghi tên dự án): lời giải thích (không dùng chữ "phi lợi
      nhuận" - PRODUCT_POLICY 3.7.4); VietQR số tiền tự do (ô nhập + mức gợi ý, chặn trên/dưới, nội dung chuyển khoản do máy chủ sinh) - MoMo,
      ZaloPay và mọi app ngân hàng quét được; GitHub Sponsors / Ko-fi / PayPal.me là liên kết ra ngoài, URL ghim trong cấu hình, ẩn khi 👤
      chưa có tài khoản. Website không xử lý thanh toán. Nút "Ủng hộ" ở chân trang ⇒ cổng bản quyền (làn C, rà opus)
      16/12/2026: XONG modal chân trang + `?app=` + VietQR kèm số tiền (`lib/vietQrSoTien.ts`, `/api/ung-ho/vietqr`, rà opus). CÒN: liên kết
      quốc tế: PayPal.me lên trang 16/12/2026 (👤 còn gửi thử 1-2 USD). GitHub Sponsors: 👤 mở ngoại lệ ADR-0036 16/12/2026, đã ghim URL +
      biểu tượng, BẬT 16/12/2026 sau khi trang Sponsors được duyệt
- [x] (BỎ 25/12/2026: ADR-0047 bộ quy ước bỏ mọi hình thức ủng hộ) **15/12/2026** (👤 hẹn làm sau 14/12): agent nhắc + hướng dẫn chủ dự án dựng kênh quốc tế theo
      `docs/huong-dan-kenh-ung-ho.md` (đã xoá) (dòng `⏰ KUH` ở STATE); nhận URL công khai ⇒ ghim vào ECO-d
- [x] ECO-e (XONG 11/12/2026: #582, Neon đã migrate, deploy-2026.12.11.3): gỡ Pro theo ADR-0030 bộ quy ước (HD-0090 đóng ở PR #371, bản 13.73.0 - sync bản đó trước): migration DROP `Entitlement`/`EntitlementEvent`/`ProReminderSent`/
      `PaymentIntent` (Neon `pg_dump` 18 + `age` TRƯỚC, migrate TRƯỚC gộp); gỡ `entitlements.ts`, `entitlementRoutes.ts`, `paymentRoutes.ts`,
      `proReminders.ts`, `playBilling.ts`, claim quyền lợi trong `oidc.ts`; `/pro` + `/chinh-sach-thanh-toan` 308 ⇒ `/ung-ho`;
      `/settings/badge` bỏ "Mã thanh toán"; console `thanh-toan` gỡ; cron nhắc gia hạn gỡ; test quét nguồn chặn "Pro" mọc lại. Rà opus làn C
- [x] ECO-f (XONG 17/12/2026, #703): hiệu năng (gộp UX3-d): Lighthouse CI LCP <= 2,5 s, CLS <= 0,1, INP <= 200 ms trên `/`, `/apps`, `/ung-ho`
      (cổng `npm run e2e:toc-do`, `docs/testing.md`; CI: `/` LCP 2287 ms INP 136 ms, `/apps` 924/128, `/ung-ho` 1626/96, CLS <= 0,002)
- [x] (HUỶ, như trên) Sau ECO-d (⏰ hỏi 👤): minh bạch ủng hộ (ECO1-f2: thống kê công khai, quản lý người ủng hộ) - chỉ khi có lượt ủng hộ thật

- [x] Lỗi avatar `id.`/`console.` (10/12/2026, PR #556): `copy-shared-assets.js` không chép `avatars/` + `eco/` ⇒ id 307 sang tsumind.com
      rồi CSP chặn, console dính trang Access. Test `sharedAssets.test.ts` canh mọi thư mục `@tsumind/ui` tham chiếu. Bài học: phiếu KN-0052

Thứ tự: ECO-a0 → ECO-a → ECO-g → ECO-h → ECO-b → ECO-c → ECO-d → ECO-e (khi có ADR) → ECO-f. Chen sau VR1 nếu KN-0050 sắp áp toàn hệ.

## Phase CON1 - Làm lại giao diện console: thanh bên trái kiểu bảng điều khiển (chủ dự án chốt 10/12/2026) - XONG 11/12/2026

Chủ dự án báo 10/12/2026 (ảnh `/security`): console không có ảnh đại diện (sửa ở #561 - `ConsoleLayout` chưa từng gắn `Avatar`) và giao
diện "quá đơn giản/thô sơ/thiếu chuyên nghiệp": 9 mục menu nằm ngang, nội dung là danh sách chữ trơn. Chủ dự án chọn bố cục **thanh bên
trái** (kiểu bảng điều khiển supabase). Chung lớp nền toàn hệ: đen tuyền + xanh logo, chỉ Sáng · Tối · Hệ thống, token (không hex), AA.

- [x] CON1-a khung (xong 10/12/2026 - `ConsoleLayout` + `QuickJump` + `AccountMenu`; Đăng xuất qua trang mới `id./signout` tiếng Việt,
      nút bấm POST, đích lọc `safeReturn` - thay trang mặc định tiếng Anh của next-auth; đo dev OWNER: axe 0 ở `/`, `/security`,
      `/accounts`, `/projects`, `/studio` × Sáng/Tối × 1440/390, 390 không cuộn ngang, thu gọn áp trước khi vẽ, ngăn kéo bẫy focus +
      Esc; test `consoleNav.test.ts`): thanh bên trái gom nhóm từ `lib/areas.ts` (thêm trường `group` + `icon`): **Nội dung** (Studio, Duyệt bài, Kiểm duyệt)
      · **Phát hành** (Dự án & phát hành, An ninh phát hành) · **Tài khoản** (Tài khoản & phân quyền) · **An ninh** (Nhật ký bảo mật); mục
      đang mở có nền nhấn + vạch xanh; thu gọn còn icon (nhớ trong localStorage, không nháy lúc vẽ); dưới 1024px thành ngăn kéo có nút mở,
      bẫy focus, Esc đóng. Thanh trên chỉ còn logo, đường dẫn vụn, ô tìm nhanh (Ctrl+K nhảy tới khu), nút avatar mở menu (tên + `@username` + vai trò, Hồ sơ ở `id.`, Về tsumind.com, Đăng xuất). Bộ chọn chế độ giữ ở chân thanh bên/chân trang cạnh `© TsuMIND`
- [x] CON1-b (xong 10/12/2026: `lib/overview.ts` + `pages/index.tsx`; `useradmin/security` thêm lọc `createdFrom`; đo dev OWNER: axe 0 ở Sáng/Tối × 1440/1024/390, không cuộn ngang) Tổng quan: thẻ số liệu theo vai trò (bài chờ duyệt, bản phát hành chờ niêm phong, sự kiện bảo mật 24 giờ, tài khoản mới 7
      ngày) đọc từ endpoint đã có - thiếu thì thêm endpoint đếm ở backend (gác quyền như route gốc); việc cần làm ngay; liên kết nhanh
- [x] CON1-c (xong 10/12/2026: `PageHeader`, `Panel`/`StatCard`, `StatusBadge`, `Toolbar`/`SearchInput`/`FilterSelect`, `DataTable` + `lib/table.ts`, test `consoleUi.test.ts`; chưa khu nào dùng - đo giao diện ở CON1-b/d) thành phần dùng chung trong `apps/console/components/ui/`: tiêu đề trang (h1 + mô tả + nút hành động), thẻ, bảng dữ liệu (cột,
      sắp xếp, lọc, phân trang, hàng rỗng/đang nạp/lỗi có chữ), nhãn trạng thái màu theo `--status-*`, ô tìm, nút phụ. Chỉ console dùng ⇒ ở
      app; nếu `id.` cần ⇒ chuyển `@tsumind/ui` sau
- [x] CON1-d áp cho từng khu: Nhật ký bảo mật (bảng: thời điểm, sự kiện có nhãn màu, tài khoản, nhà cung cấp, IP, thiết bị; lọc theo loại/
      tài khoản/khoảng ngày), Tài khoản & phân quyền, Dự án & phát hành, An ninh phát hành, Duyệt bài, Kiểm duyệt, Studio (giữ trình soạn)
  - [x] d1 Nhật ký bảo mật (10/12/2026: `DataTable` + lọc tài khoản/loại/khoảng ngày lưu trên URL, đảo chiều; `useradmin/security`
        thêm `q`/`type`/`createdTo`/`order`; đo dev OWNER: axe 0 ở Sáng/Tối × 1440/1024/390, không cuộn ngang trang)
  - [x] d2 Tài khoản & phân quyền (10/12/2026: `DataTable` + sắp xếp ở máy chủ (`useradmin/list` nhận `sort`/`order`, danh sách
        trắng 3 cột), cột trạng thái, tạo trong hộp thoại, `ConfirmDialog` thay `confirm()`/`prompt()`, bí danh thư dạng bảng; đo dev
        OWNER: axe 0 ở Sáng/Tối × 1440/1024/390 + trong hộp thoại, bảng vừa khung ở 1440, trang không cuộn ngang)
  - [x] d3 Dự án & phát hành + An ninh phát hành (11/12/2026: `DataTable`, bản phát hành mở thành khối dưới bảng, lọc trạng thái/nền
        tảng lưu trên URL, lỗi tải không còn trông như rỗng, `ConfirmDialog` thay `confirm()`; đo dev OWNER: axe 0 ở Sáng/Tối ×
        1440/1024/390, không cuộn ngang trang)
  - [x] d4 Duyệt bài, Kiểm duyệt, Studio (11/12/2026: `DataTable` + bộ lọc/từ khoá trên URL (`lib/contentFilters.ts`), `ConfirmDialog`
        thay `prompt()`/`confirm()`/`Modal` tự dựng, xem bài trong hộp thoại; Studio bỏ thanh bên lồng thứ hai, thành dải tab
        ngang, `StatCard` ở Tổng quan, trình soạn giữ nguyên; CSS thanh công cụ trình soạn chuyển sang console (top 3.5rem);
        `Modal` dùng chung đổi `h3` → `h2` (axe `heading-order` ở mọi hộp thoại); đo dev OWNER: axe 0 ở Sáng/Tối × 1440/1024/390
        × 6 trang + hộp thoại, không cuộn ngang, thanh công cụ dính khít thanh tiêu đề)
- [x] CON1-e (11/12/2026: XONG, đã deploy console `6b07ec6d` + frontend `deploy-2026.12.11.1`, `prod:dem-noi-dung` đạt; nghiệm thu dev - typecheck + 172 test console xanh; axe 0, một h1, không cuộn ngang ở 8 trang x Sáng/Tối x 1440/1024/390 cho CẢ OWNER (`tsudev`) và ADMIN (`alice` nâng tạm + TOTP tạm, đã trả về MEMBER); bắt được 1 lỗi: Tổng quan của ADMIN chưa bật 2FA có HAI h1 - `MfaRequiredNotice` nhận prop `heading`; chủ dự án xem console sau Access) nghiệm thu: typecheck + test console xanh; axe 0 lỗi ở cả Sáng/Tối (chờ >= 3s sau đổi chế độ); đo trình duyệt 1440/1024/390px
      đủ mọi khu theo vai trò ADMIN + OWNER (dev, `bob`/`tsudev`); `contrast.test.ts` xanh; deploy console + chủ dự án xem sau Access

Ràng buộc: `Đối soát thanh toán` gỡ ở ECO-e (gỡ Pro) - CON1 không làm lại trang đó; nếu ECO-e chưa xong thì để mục đó ở nhóm Tài khoản
nguyên dạng. Không đổi cổng quyền (vai trò ở client chỉ để vẽ, backend đọc DB). Thứ tự: CON1-a → c → b → d → e; chen trước ECO-b nếu chủ
dự án muốn sớm (cùng làm thành phần kính mờ).

## Phase VR1 - Bí mật nâng bản kê riêng từng sản phẩm (phiếu HD-0065 từ tsufiles, 09/12/2026) - XONG 13/12/2026 (#627)

Thay `VERSIONS_RAISE_TOKEN` chung (một giá trị ở N repo ⇒ lộ một repo là nâng được `latest` của MỌI sản phẩm). Vùng `release-signing` +
`backend-api`; làm SAU UX3-a 5.3b hoặc chen trước nếu KN-0050 sắp áp toàn hệ. Rà opus làn C (đổi xác thực).

- [x] Map `<sản phẩm> → SHA-256(bí mật)` phía máy chủ (biến môi trường dạng danh sách), so thời gian hằng, bí mật < 32 byte từ chối,
      `TrustAuditLog` ghi sản phẩm; (nên có) phạm vi kênh theo bí mật
- [x] Giai đoạn chuyển: bí mật chung còn nhận tới hạn ghi rõ, mỗi lượt dùng ghi cảnh báo kiểm toán; hết hạn gỡ
- [x] Sinh + phân phối (`~/.config/tsumind/versions-raise-<sp>.env` 600, đặt máy chủ + Environment `versions` không in giá trị): tsudisk + tsufiles + tsuscan (WEB-0016) trước
- [x] Test: bí mật sản phẩm A bị từ chối ở sản phẩm B; `docs/release-signing.md`; điền "Kết quả" HD-0065 + báo KN-0050
- [x] (25/12/2026, sớm hơn hẹn vì không repo nào còn dùng) Gỡ `VERSIONS_RAISE_TOKEN` khỏi mã và `render.yaml`
- [x] (25/12/2026, chủ dự án xoá) Biến `VERSIONS_RAISE_TOKEN` ở Render; đo lại endpoint nâng bản kê vẫn trả 401 khi không có bí mật
- [x] (27/12/2026) Máy chủ nhận token OIDC của GitHub Actions ở `/api/versions/raise-oidc/*`, song song với bí mật (`docs/release-signing.md`). Chủ dự án đã duyệt máy chủ khoá
      ở ADR-0054 mục 4 (`v13.167.1`)
- [ ] Các repo sản phẩm chuyển sang OIDC theo phiếu XD-0113 (làm ở bộ quy ước trước); chuyển hết thì gỡ `VERSIONS_RAISE_TOKENS`

Nghiệm thu: tiêu chí mục 6 phiếu HD-0065.

## Phase UX3-n - Hoạ tiết theo thể loại thay nền gradient (chủ dự án yêu cầu + uỷ quyền agent chọn phương án, 05/12/2026)

Thứ tự đã chốt (agent chọn theo uỷ quyền 05/12): **UX3-n → UX3-a..d (gồm `/settings/profile`) → Phase TEAM**.
Lý do: UX3-n nhỏ, thấy ngay và tạo ra hệ hoạ tiết dùng lại cho cả site; UX3-a..d theo TDD v2 đã đo lỗi thật; TEAM cần migration + ADR.

- [x] Bỏ `linear-gradient` ở `HomeShowcase.tsx` (4 thẻ + băng chuyền trò chơi) và `EcoIcon.tsx` (nền phẳng `tint[0]` + hoạ tiết `tint[1]`)
- [x] Hệ hoạ tiết SVG theo thể loại, vẽ bằng token (không hex, không ảnh ngoài ⇒ không đụng CSP/`budget:js`): Ứng dụng = lưới
      mạch, Tài liệu = dòng kẻ giấy, Blog = vân chữ/dấu ngoặc kép, Trò chơi = lưới điểm ảnh; độ đậm thấp, một nền liền mạch.
      Chốt kỹ thuật: `.tsu-pt` ở globals.css - ô lặp SVG data URI làm MASK trên nền token, vẽ ở `::before` của chính thẻ cha
      (bản đầu là component SVG nội tuyến: +0,9 KB JS mỗi trang ⇒ trượt `budget:js`, bỏ)
- [x] Dùng chung cho thẻ app `/apps` (`EcoAppCard`) theo danh mục `ecosystem.ts` (`tsu-pt-<category>`, độ đậm ×0,35 vì `--text-muted` Tối)
- [x] `prefers-reduced-motion` tắt hiệu ứng chuyển động của hoạ tiết (trượt một ô bằng `mask-position` khi rê chuột)
- [x] Ảnh trước-sau 390/1366 Sáng + Tối vào `docs/thiet-ke/anh/` (`ux3-n-*.webp`; ảnh "trước" chụp từ tsumind.com = `main` `9dcdc59`)

Nghiệm thu: `contrast.test.ts` (chữ trên nền hoạ tiết đạt AA hai chế độ), axe 0 critical/serious, 390 px không cuộn ngang, `budget:js` không tăng.

Đo 05/12/2026: `test/categoryPattern.test.ts` (đọc `--pt-a`/`--pt-k` từ CSS, đo chữ trên nền phủ hoạ tiết tối đa hai chế độ - 25 test xanh,
tăng `--pt-a` mạch in lên 0,4 ⇒ 3 test đỏ); axe 0 critical/serious (`/`, `/apps` × 390/1366 × Sáng/Tối); 390 px không cuộn ngang;
`budget:js` `/` 157,7 KB, `/apps` 154,4 KB = đúng `main` (byte gzip chênh +10/+11 B do tên lớp).

## Phase BCND - "Báo cáo nội dung": modal + trang kiểm duyệt (chủ dự án yêu cầu + uỷ quyền 17/12/2026; = P8 phần MD-08/AD-06)

Hiện trạng (đo 17/12/2026): nút "Báo cáo nội dung" ở `/blog/[slug]` chỉ là liên kết `/rules#bao-cao` (vỏ từ UX3-c5); không bảng, không
route, không trang quản lý. Đích: người đọc bấm ⇒ MODAL nổi đủ trường; MODERATOR+ xem, lọc, xử lý ở console. Làn C (route ghi công khai
mới + migration) ⇒ rà độc lập opus. Migration: `db:migrate` lên Neon TRƯỚC khi gộp, `pg_dump` 18 mã hoá age trước (bộ nhớ "Cách migrate Neon").

- [x] a. ADR của repo `docs/adr/0009-bao-cao-noi-dung.md` (ngắn): mô hình dữ liệu, ai thấy gì, lưu bao lâu, không thu thập gì thêm. Dữ liệu cá nhân: email liên hệ TUỲ CHỌN,
      không lưu IP thô (chỉ băm có muối theo ngày để chống spam), xoá báo cáo đã đóng sau 180 ngày (ghi ở `/privacy`)
- [x] b. Migration mới `ContentReport` (id, targetType POST|DOC|PROJECT|APP|PROFILE, targetSlug, targetTitle chụp lúc gửi, reason enum
      SPAM|SAI_SU_THAT|VI_PHAM_BAN_QUYEN|NOI_DUNG_DOC_HAI|LUA_DAO|DU_LIEU_CA_NHAN|KHAC, detail ≤ 2000, evidenceUrl tuỳ chọn, contactEmail
      tuỳ chọn, reporterId tuỳ chọn, ipHash, status MOI|DANG_XU_LY|DA_XU_LY|BAC_BO, resolution ≤ 2000, handledById, timestamps) + chỉ mục
      (status, createdAt) và (targetType, targetSlug); `ContentReportEvent` nhật ký đổi trạng thái (ai, khi nào, ghi chú). `db:generate`
- [x] c. content-service `POST /api/reports` (công khai, xác thực tuỳ chọn): Turnstile kiểm ở MÁY CHỦ (dùng chung `turnstile.ts` - chuyển
      vào package nếu cần), `createRateLimit` theo IP + theo đích (vd. 5/giờ/IP, 20/ngày/đích), đích PHẢI tồn tại và công khai, trùng
      (cùng IP băm + đích + lý do trong 24 h) ⇒ 200 không tạo bản ghi mới; chuỗi cắt + kiểm độ dài; trả mã báo cáo ngắn để người gửi tra lại
- [x] d. content-service `/api/admin/reports` GET (lọc trạng thái/lý do/loại đích/từ khoá, phân trang) + PATCH trạng thái (bắt buộc ghi
      chú khi BAC_BO/DA_XU_LY) - `requireModerator` (DB + 2FA), ghi `ContentReportEvent`; thêm tiền tố vào bảng `backend-bundle`
- [x] e. BFF `apps/frontend-main/pages/api/<domain>` mở đường `POST reports` (CORS, `clientIp.ts` cho IP); console mở `/api/admin/reports`
- [x] f. `components/ReportDialog.tsx` (Modal `@tsumind/ui`): đích (chỉ đọc), lý do (select có mô tả từng mục), mô tả (bắt buộc, đếm ký tự),
      liên kết bằng chứng, email liên hệ tuỳ chọn, ô đồng ý "thông tin trung thực", Turnstile, trạng thái gửi/thành công (hiện mã báo cáo)/lỗi;
      focus trap + Esc; gắn ở `/blog/[slug]`, `/docs/[slug]`, `/projects/[slug]`, `/apps/[slug]`; giữ `/rules#bao-cao` làm đường dự phòng không JS
- [x] g. Console `pages/moderation.tsx` (MODERATOR+): bảng DataTable lọc/tìm trên URL, đếm theo trạng thái, ngăn chi tiết (nội dung báo cáo,
      liên kết tới đích, lịch sử sự kiện), nút chuyển trạng thái có ghi chú, liên kết "Gỡ/lưu trữ bài" sang `review`; thẻ "Báo cáo mở" ở tổng quan
- [x] h. Test: service (Turnstile sai/thiếu, rate limit, đích không tồn tại, trùng, quyền admin 403/200, ghi sự kiện), BFF, `reportDialog`,
      console; E2E: mở modal, gửi (Turnstile chế độ thử), thấy ở console
- [x] i. (XONG 17/12: chủ dự án xác nhận BCND + /moderation hoạt động tốt; trước đó CÒN 👤 gửi một báo cáo thật qua giao diện ở tsumind.com, thấy ở console.tsumind.com/moderation rồi đóng; widget Turnstile nạp được, headless không qua thử thách; đã đạt: providers chỉ github+google, `prod:dem-noi-dung`, axe+390px ở E2E CI) Nghiệm thu: axe 0 serious/critical hai chế độ (modal mở), 390 px không cuộn ngang, `budget:js` +≤ 2 KB trang đọc (modal nạp động),
      production: gửi một báo cáo thử ⇒ hiện ở console ⇒ đóng; `/privacy` + `/rules#bao-cao` cập nhật

## Phase TEAM - Trang Đội ngũ + hồ sơ công khai người đóng góp (chủ dự án yêu cầu 05/12/2026; sau P7)

Quyết định agent (uỷ quyền 05/12; bảo mật/riêng tư đặt trước): hồ sơ công khai **chỉ tự bật (opt-in, mặc định tắt)** và chỉ cho
AUTHOR+ hoặc người có đóng góp GitHub vào repo hệ sinh thái - không mở cho mọi tài khoản (giữ tinh thần LG-02, chống spam/mạo danh).

- [x] ADR của repo `docs/adr/0008-origin-tai-khoan-va-ho-so-cong-khai.md` (12/12/2026; phương án C: giữ `id.` cho mọi thao tác xác thực, hồ sơ công khai + `/settings/profile` về `tsumind.com`) - bản gốc ghi `0008-ho-so-cong-khai.md`: (khác ADR-0008 bộ quy ước): sửa LG-02 + mục "Không làm" của TDD v2 (bỏ loại trừ `/authors/[username]`, đặt tên `/people/[username]`; `/author*` cũ đã 308 sang `/studio`)
- [x] (12/12, rà độc lập PR #614) Điều kiện bật hồ sơ TẠM chỉ AUTHOR+ ở cả đường ghi lẫn đường đọc: "có GitHub liên kết" KHÔNG đủ
      (đăng ký GitHub mở). Nhánh người đóng góp GitHub chờ danh sách login đã xác minh từ `scripts/eco-contributors.js`
- [x] Migration (Neon TRƯỚC merge): cờ `profilePublic`, liên kết GitHub đã xác minh qua OAuth (không tự khai), trường giới thiệu/liên kết
- [x] `/team`: lưới người đóng góp (nguồn `contributors.json` GitHub công khai + hồ sơ đã bật); `/people/[username]`: ảnh, giới thiệu,
      liên kết; ISR như trang đọc công khai. CHƯA làm: "các app đã đóng góp" theo người - `contributors.json` chỉ có SỐ người/repo, không có danh sách login ⇒ cần mở rộng `scripts/eco-contributors.js` (việc kế)
- [x] `/settings/profile`: công tắc "Hiện hồ sơ công khai" + xem trước thẻ hồ sơ
- [x] Hồ sơ tắt/không đủ điều kiện ⇒ 404 (không lộ sự tồn tại tài khoản); `noindex` khi chưa có nội dung (13/12: `notFound` vẽ
      trang 404 CHUNG, giống hệt đường không tồn tại; E2E `e2e/tests/team-profile.spec.js` bật/tắt + axe 0 critical/serious 2 chế độ)
- [x] (13/12) `/settings/profile`: công tắc vô hiệu + lời giải thích với tài khoản dưới AUTHOR (hồ sơ đang bật vẫn TẮT được)
- [x] (13/12) Nhánh người đóng góp GitHub: `scripts/eco-contributors.js` ghi `packages/auth/src/eco-contributors.json` (khoá ID SỐ
      GitHub, không login) ⇒ `profileEligible` (`@tsumind/auth`) mở điều kiện bật/đọc hồ sơ + "Ứng dụng đã đóng góp" ở `/people`
      (app fork ghi "qua dự án gốc"); đo 13/12: 389 người khác nhau, TẤT CẢ từ repo gốc của app fork
- [x] Liên kết GitHub cũ `handle = null`: làm tươi ở lần đăng nhập GitHub kế (đã có ở `oauth/upsert` từ #614; 13/12 thêm test `oauthLink.test.ts`)

Nghiệm thu: E2E bật/tắt hồ sơ, test 404 cho hồ sơ tắt, axe 0 critical/serious, ISR giữ cache khi backend lỗi.

## Phase UX3-ic - Icon sản phẩm trong menu "Hệ sinh thái" trên di động (chủ dự án yêu cầu 12/12/2026; sau TEAM) - XONG 13/12/2026

Hiện trạng đo 12/12 (ảnh chủ dự án gửi, khung 400px): menu PC (`EcosystemMenu.tsx`) có logo từng sản phẩm; accordion di động
`MobileEcosystem` (`SiteHeader.tsx`) chỉ có chữ tên app ⇒ khó phân biệt sản phẩm.

- [x] `MobileEcosystem`: mỗi dòng app/trò chơi có icon cùng nguồn với menu PC (`EcosystemMenu.tsx`: `<img>` logo thật khi cùng origin
      site chính; khác origin ⇒ ô glyph `tint` + `icon`, không mạng, không nới CSP) - rút phần vẽ icon thành MỘT thành phần dùng chung
      cho cả hai menu, không chép lại
- [x] Kích thước/bố cục: hàng cao >= 44px (vùng chạm), icon ~24-28px bo góc như PC, tên + (nếu vừa) nhãn trạng thái, `alt=""` (tên đã có chữ)
- [x] Hai chế độ Sáng/Tối (logo có bản nền sáng/tối như thẻ `EcoAppCard`), cú pháp lazy/`decoding="async"` để menu mở không giật
- [x] Test: quét nguồn canh `MobileEcosystem` và `EcosystemMenu` dùng chung một thành phần icon; mọi app/game trong `ecosystem.ts` có icon
      hoặc glyph dự phòng; `contrast.test.ts` không đổi

Kết quả 13/12: `packages/ui/src/components/EcoMark.tsx` dùng chung (PC 28px, di động 24px); đo dev 360/400: 18/18 hàng app/game
44px (trước 37px), 26 ảnh logo (trước 0), 0 cuộn ngang; `id.` 18 ô glyph, 0 ảnh; axe 0 vi phạm (menu mở, Sáng + Tối, 360 + 1024).
Ảnh `docs/thiet-ke/anh/ux3-ic-menu-*-{truoc,sau}.png` (768 là mega-menu PC - menu di động chỉ dưới `md`; PNG vì máy không có `cwebp`).

Nghiệm thu: ảnh trước-sau 360/400/768 sáng + tối (`docs/thiet-ke/anh/`), axe 0 critical/serious khi mở menu, 0 cuộn ngang.

## Phase LO1 - Cổng `id.`: điều hướng về `tsumind.com` (phiếu `20261203-LO1`, từ tsutmylink)

- [x] `SiteHeader`/`SiteFooter`/`Layout` (`packages/ui`) nhận `navBase` (prop, hoặc `NavBaseProvider` - `lib/navBase.tsx`); `apps/id/_app.tsx`
      bọc `NavBaseProvider base={MAIN_URL}` (phủ cả `AuthShell` dùng chung) ⇒ logo, Trang chủ/Ứng dụng/Blog/Tài liệu/Tải ứng dụng/`/search`,
      Giao diện/Huy hiệu và mọi liên kết tương đối của chân trang là URL tuyệt đối; `frontend-main` giữ tương đối; `/` vẫn trong `GATE_PATHS`.
      `apps/console` dùng `ConsoleLayout` riêng (không dùng header chung) - `/`, `/login` của nó là đường của chính console, không đổi
- [x] `apps/id/pages/login.tsx`, `signup.tsx`: `/terms`, `/privacy` dùng `MAIN_URL` (thêm `noreferrer` cho `target="_blank"`)
- [x] Bỏ `interest-cohort` khỏi `Permissions-Policy` (`apps/id`, `apps/console`; `tsumind.com` vốn không có - cảnh báo đo được ở đó là
      sau khi đi qua `id.`)
- [x] CSP `img-src` `CDN_SRC` (id + console) `cdn.tsudev.com` → `cdn.tsumind.com` (D-18). Đo 03/12: CẢ HAI tên chưa có DNS (miền R2
      tuỳ chỉnh chưa gắn, gắn ở UX3-e)
- [x] Test hồi quy: `packages/ui/test/navBase.test.ts` (render header + footer 3 trạng thái phiên, có/không `navBase`, quét nguồn),
      `apps/id/test/navBase.test.ts` (href tương đối của cổng chỉ là đường cổng; `_app` bọc provider; không `interest-cohort`)
- [x] E2E `e2e/tests/id-nav.spec.js` (project `app`): logo + 4 mục từ `/login` và `/settings/security`, phản hồi điều hướng đầu tiên từ
      site chính và không 3xx - CHƯA chạy được ở máy (Postgres dev `~/.tsudev/pgdata` báo `control file appears to be corrupt`) ⇒ đo ở
      CI job `e2e-app`
- [x] Sau deploy `id` + đo production theo phiếu mục 6 (03/12: #473 gộp `2574dc5`, E2E 10/10 trên CI; Worker `tsudev-id` `8e9b9fa1`,
      `tsudev-console` `aae26720`; tiêu chí 1 + 2 của phiếu ĐẠT - phiếu chờ tiêu chí 3 = UX3-m)

Nghiệm thu: phiếu LO1 mục 6 (đi thẳng tới `https://tsumind.com/...`, không vòng 307; hết cảnh báo `interest-cohort`).

## Phase UX3-m - Tái cấu trúc modal/thẻ ứng dụng (phiếu `20261203-LO1` mục 2C, chủ dự án yêu cầu) - XONG 03/12/2026

`EcoAppCard.tsx`, `DownloadModal.tsx`, `HomeShowcase.tsx` - chuyên nghiệp, hiện đại, nhất quán lớp nền:

- [x] `ecoAuthorship()` (`packages/ui/src/lib/ecosystem.ts`) trả `{ author, contributors, selfDeveloped }`; `ecoContributorsLabel()`;
      `ecoAuthorLine()` còn làm chữ trơn tiếng Việt ("Tác giả: TsuMIND - Tự phát triển" / "+ N người đóng góp") (+ test)
- [x] Wordmark TSUMIND: `build-assets.js` `wordmarkOf()` CẮT từ master (bỏ cú theo khe cột, bỏ đường mạch gạch chân theo khe hàng - không
      vẽ lại) ⇒ `public/brand/tsumind-wordmark{,-light}-{16,32,48}h.*`; `Logo variant="wordmark"` hai bản theo `.tsu-logo-dark/-light`
      (Tối: chữ sáng; Sáng: Midnight Navy gốc), CẢ HAI bản `alt="TsuMIND"` (bản ẩn `display:none`)
- [x] 0 người đóng góp ngoài ⇒ nhãn `success` + icon `check` "Tự phát triển"
- [x] "N người đóng góp" = `Badge tone="info"` + icon `users` (cặp `--info-ink/--info-tint` đã có trong `contrast.test.ts`, AA hai chế độ)
- [x] Thẻ app (`EcoAppCard`): `AuthorLine` dưới tên + hàng nhãn `AuthorBadges` (tác giả + danh mục) CHIẾM CẢ BỀ RỘNG thẻ (trong cột tên
      nhãn chồng 3 tầng ở mọi bề rộng); ảnh trước-sau 360/768/1366/1920 sáng + tối: `docs/thiet-ke/anh/ux3-m-the-ung-dung-truoc-sau.webp`;
      axe 0 critical/serious `/apps` 1280 + 390 hai chế độ, 0 cuộn ngang (đo 03/12 trên `next dev`); E2E `eco-cards.spec.js` cập nhật
- [x] Rà `DownloadModal.tsx` (đo 03/12 bằng trang nháp dữ liệu mẫu - Postgres dev vẫn hỏng): tab macOS/Linux gắn "· Tạm dừng" + ghi chú
      "Tạm dừng phát triển ... bản cuối, không nhận bản mới" (ADR-0009, ngoại lệ `ADR0009_CONTINUING` theo slug; `lib/releasePlatform.ts`);
      thanh tab nay có ←/→/Home/End + `tabIndex` lăn + `tabpanel` (chú thích cũ đòi mà mã chưa làm); test `releasePlatform.test.ts`;
      axe 0 critical/serious hộp thoại 360 + 1366 hai chế độ. `HomeShowcase.tsx`: không có dòng tác giả/trạng thái nền tảng, bố cục ổn
      360-1920 hai chế độ, 0 cuộn ngang - không cần sửa

Nghiệm thu: phiếu LO1 mục 6 + `contrast.test.ts` + axe 0 critical/serious hai chế độ.

Đã nghiệm thu 03/12/2026: #477 gộp `98f07cc`, deploy `deploy-2026.12.03.3`; đo production trang chủ + `/apps`, Sáng + Tối, 1280 + 390 px:
11/11 dòng "Tác giả" có ảnh chữ TSUMIND tải xong, 0 chữ "Author/Contributor", 0 cuộn ngang, axe 0 critical/serious (đo với `bypassCSP`
vì CSP production chặn chèn axe - E2E `eco-cards.spec.js` trỏ production trượt đúng ở bước đó, mọi khẳng định trước nó đạt).

## Phase TM-REN - Đổi tên tài nguyên nền tảng `tsudev-*` → `tsumind-*` (chủ dự án yêu cầu 08/12/2026; ADR-0029) - XONG 09/12/2026 (còn 👤)

Phiếu gửi phiên điều phối: `tsumind-standards` `logs/handover/20261208_XD-0032_doi-ten-tai-nguyen-nen-tang-tsumind.md`. D-07 / P5-T03:
KHÔNG đổi định danh khi chưa có ADR + runbook. R2 `tsudev-next-cache`, D1 `tsudev-luot-xem` GIỮ tên.

- [x] Tên hiển thị: Neon project về org TsuMIND (08/12), bot Telegram "TsuMIND Cảnh báo site" (08/12)
- [ ] 👤 Tên hiển thị: GitHub OAuth App → TsuMIND (+ chuyển về `tsumind-org`), Google Cloud project/Branding/client, tài khoản Cloudflare,
      Neon project name `tsumind` - đi cùng XK-0001 nhóm C
- [x] ADR-0029 (bộ quy ước v13.65.0, sync v13.66.0 #541) - thay cho "chờ ADR"
- [x] Worker cron `tsudev-newsroom-cron` ⇒ `tsumind-canh-site-cron` (09/12): deploy không cron, 8 secret qua stdin từ tệp nguồn
      (`keys/noi-bo.env`, `neon-tsumind-chi-doc.env`, `telegram-tsumind-canh.env`), gỡ cron Worker cũ TRƯỚC (API `PUT schedules []`) rồi
      deploy có cron; Worker mới + cũ `workers_dev`/`preview_urls` tắt; Worker cũ giữ làm đường lùi tới TM11
- [x] `tsudev-console` ⇒ `tsumind-console` (09/12): Worker giữ chỗ (503, không tên miền) + 5 secret từ `keys/noi-bo.env`,
      `~/.config/tsudev/keys/console-access.env` ⇒ deploy thật, wrangler chuyển 2 custom domain; Access vẫn chặn trước (302 đăng nhập).
      [x] 👤 chủ dự án đăng nhập `console.tsumind.com` 09/12 16:32 - trang Tổng quan hiện đủ (Access + 2FA qua Worker mới)
- [x] `tsudev-id` ⇒ `tsumind-id` (09/12): cùng cách; `TURNSTILE_SITE_KEY` (công khai) lấy từ `/api/turnstile-site-key` đang chạy;
      đo trước/sau khớp (`/api/auth/providers` 3 provider, csrf 200, 2 tên miền 307); đăng nhập sai thử ⇒ 401, log Render không lỗi biên
- [x] `tsudev` ⇒ `tsumind` (09/12 ~17:00): 👤 chủ dự án tạo secret OAuth mới (GitHub "Generate a new client secret", Google "Add
      secret") nhận qua `tsu-nhan-bi-mat` ⇒ `~/.config/tsumind/oauth-{github,google,client-id}-tsumind.env` (600); thử secret bằng `code` giả
      (GitHub `bad_verification_code`, Google `invalid_grant` = client hợp lệ); Worker giữ chỗ + 8 secret (bỏ `TURNSTILE_SITE_KEY` - không
      còn mã đọc) ⇒ deploy thật chuyển 4 custom domain; service binding tự trỏ `tsumind`; `workers_dev`/`preview_urls` ghi rõ `false`.
      Đo trước/sau khớp; luồng đăng nhập chuyển tới GitHub/Google đúng Client ID + callback. [ ] 👤 xoá secret OAuth CŨ sau khi đăng nhập thử
- [x] Render `tsudev-backend` ⇒ `tsumind-backend` (09/12): 👤 tắt Auto Sync Blueprint (Blueprint cũng đổi tên `tsumind-backend`) + đổi tên
      dịch vụ; `render.yaml` cùng PR; URL `tsudev-backend.onrender.com` giữ. `tsudev-sso-2pvu` KHÔNG còn trong tài khoản. [x] deploy `main` sau #545 live, không dịch vụ trùng; [ ] 👤 bật lại Auto Sync
- [x] Worker `tsudev-mta-sts` ⇒ phiếu XD-0039 (`tsumind-infra`); `tsudev-swico` ⇒ XD-0038 (`tsuswico`) - bộ quy ước thêm vào ADR-0029 5.1-5.3
- [x] Pages `tsudev`: KHÔNG tồn tại (09/12, token workers nay có `Cloudflare Pages: Read`): 10 dự án Pages, 8 dự án `tsudev-*` của repo game/
      tsutramon/nuicam3d - đã trong danh sách KHÔNG xoá ADR-0029 5.2; repo này không có dự án Pages nào
- [x] Mỗi Worker theo sổ tay (5/5 Worker + Render xong 09/12); Worker cũ `tsudev`, `tsudev-id`, `tsudev-console`, `tsudev-newsroom-cron` GIỮ không route/cron/workers.dev - gỡ ở TM11

Nghiệm thu: không Worker/service nào mang tên cũ ngoài danh sách giữ của ADR; site, đăng nhập, cron, cổng hạn mức Neon chạy như trước.

## Phase TM7b - Phần chờ (làm ngay khi điều kiện đạt, không chờ phiếu mới)

| Mục                           | Việc                                                                                                                                                                                                                                                                                                         | Mở khoá khi                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| B9 / TM6                      | Gom `tsudev.com` về `config/topology.json` (`prod.domain` + `legacyDomains`), đổi sang `tsumind.com`; CSP/CORS/OAuth giữ tên cũ tới TM11                                                                                                                                                                     | ĐÃ MỞ 01/12: `tsumind.com` 200 (TMD1 #436). Đi cùng TM5; 👤 callback OAuth + Turnstile - phiếu TM56 |
| ~~Chữ nguyên văn~~ XONG 03/12 | `TsuMIND Pro` + modal bản không chính thức (pay.ts, proRenewal.ts, proReminders.ts, appGate.ts) - sync v12.1.0, PR PH3/WEB1                                                                                                                                                                                  | -                                                                                                   |
| ~~`data-product="tsudev"`~~   | XONG 25/12/2026 (#824): ba app mang `data-product="tsumind"`                                                                                                                                                                                                                                                 | -                                                                                                   |
| `MAIL_FROM` production        | Tên hiển thị người gửi `TsuMIND <no-reply@...>`                                                                                                                                                                                                                                                              | 👤 sửa biến Render; email `@tsumind.com` khi TM10 xong                                              |
| B9c (12/12)                   | XONG #607: sound-db `website` ⇒ `sound.tsumind.com` (canonical đo 200), `trust.json` cập nhật. Compass ⇒ `compass.tsumind.com` 15/12 (200, tên cũ 301; canonical còn tên cũ - phiếu HD-0007 ở app-la-ban). 26/12/2026: `pkg`, `contact` đã sống ở tên mới, danh bạ và bản chụp kho gói đã trỏ tên mới ⇒ XONG | -                                                                                                   |
| B10                           | winget/Scoop/Homebrew ID mới (`tsudev.cwico` ...) trong danh bạ `/apps`, `install.ps1`                                                                                                                                                                                                                       | repo sản phẩm phát hành ID mới (TM9)                                                                |
| ~~D-19~~                      | XONG 26/12/2026: La bàn trỏ `tsumind-org/app-la-ban` (danh bạ, bản chụp người đóng góp, test); script không nhận repo dưới `tsudev-tsudev` nữa                                                                                                                                                               | -                                                                                                   |
| TM5                           | `id.tsumind.com`, issuer mới, Related Origin Requests cho passkey                                                                                                                                                                                                                                            | phiếu `20261130-TM56`                                                                               |
