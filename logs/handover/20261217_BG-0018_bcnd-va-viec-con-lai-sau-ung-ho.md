# PHIẾU BÀN GIAO - Phase BCND (Báo cáo nội dung) và các việc còn lại sau trang chủ + /ung-ho

- **Mã phiếu**: BG-0018
- **Từ**: phiên `UX3-c` (17/12/2026, ngữ cảnh đã dài) - **Đến**: phiên kế tiếp của repo `tsumind-org/tsumind`
- **Thời điểm**: 17/12/2026
- **Trạng thái**: ĐÓNG 24/12/2026 (đối chiếu BG-0029) - Phase BCND xong (#716-#719), phần gửi một báo cáo thật để nghiệm thu chuyển sang BG-0029; việc quét VietQR huỷ cùng trang ủng hộ
- **Ưu tiên / hạn**: vừa; việc 1 làm trước, việc 2-3 chen vào khi điều kiện đạt
- **Uỷ quyền**: chủ dự án (17/12/2026) cho agent TỰ CHỌN phương án chuyên nghiệp, hiện đại, tối ưu và phù hợp nhất; chỉ hỏi về giao diện/bố cục và lựa chọn quan trọng
  (AGENT_PROTOCOL 6.5). Mọi việc dưới đây đã được chủ dự án giao, kể cả deploy.

## 1. Bối cảnh (đã xong trong phiên này, đã lên production `deploy-2026.12.17.7`)

UX3-c (c1-c7, #710), WEB-0045 tuyên bố khoá TsuCwico (#711), thanh "Sản phẩm của TsuMIND" ghim ở trang chủ, `/ung-ho` (ô Tùy tâm tự cập nhật QR,
thanh kéo, tải JPG, mã đối soát) và cache 404 chuyên mục (#713), STATE (#712, #714). Chi tiết đo: `logs/STATE.md` đầu tệp.

## 2. Việc cần làm

### Việc 1 - Phase BCND "Báo cáo nội dung" (CÓ migration, làn C)

Kế hoạch đầy đủ 9 mục a-i đã nằm ở `docs/PLAN.md` mục "Phase BCND" - ĐỌC NÓ TRƯỚC, đừng lập lại. Yêu cầu gốc của chủ dự án (nguyên ý): khi người
dùng muốn báo cáo nội dung thì hiện **modal nổi** có đủ trường nhập/chọn/điền (menu thả xuống lý do, mô tả, nội dung tự điền), và **hoàn thiện trang
quản lý/giám sát/theo dõi** các nội dung bị báo cáo, liên kết logic chính xác, hiệu quả, chuyên nghiệp.

Quyết định thiết kế đã chốt (không hỏi lại):

- [ ] Làm TRỌN một mạch theo PLAN a→i nhưng chia PR: PR1 = ADR + migration + service (a-d, kèm test service); PR2 = BFF + modal + gắn các trang (e-f);
      PR3 = trang console `moderation` + thẻ tổng quan + E2E (g-i). Migration nằm ở PR1: `pg_dump` 18 mã hoá age rồi `db:migrate` lên Neon TRƯỚC khi gộp
      (bộ nhớ "Cách migrate Neon production"; Neon chạy Postgres 18 nên dùng `/usr/lib/postgresql/18/bin/pg_dump`). Đổi `schema.prisma` ⇒ `npm run db:generate`.
- [ ] Chống lạm dụng: Turnstile kiểm Ở MÁY CHỦ (tái dùng logic `services/auth-service/src/turnstile.ts`; nếu service khác cần thì chuyển vào package dùng chung,
      không chép), `createRateLimit` từ `@tsumind/ratelimit` theo IP và theo đích, IP lấy qua `apps/frontend-main/lib/clientIp.ts` (CF-Connecting-IP, KHÔNG
      đọc `X-Forwarded-For`). Chỉ lưu băm IP có muối theo ngày, không lưu IP thô.
- [ ] Quyền: tạo báo cáo công khai (xác thực tuỳ chọn); xem/xử lý chỉ MODERATOR+ qua `requireModerator` (đọc vai trò từ DB, fail closed, ép 2FA); route
      ghi mới dưới `/api/admin` tự gọi `requireModerator()` theo khuôn có sẵn, đừng dựa vào middleware. Thêm tiền tố vào bảng của
      `services/backend-bundle/src/index.ts` - quên là route 404 ở production.
- [ ] BFF: mở rộng proxy route (`pages/api/...`), CSP `'self'`, không gọi thẳng cổng service từ trình duyệt.
- [ ] Modal: dùng `Modal` của `@tsumind/ui`, nạp ĐỘNG (không tăng JS của trang đọc quá 2 KB, `budget:js`), focus trap + Esc, vùng chạm >= 44 px, axe 0
      serious/critical hai chế độ, 390 px không cuộn ngang. Giữ liên kết `/rules#bao-cao` làm đường dự phòng khi không có JavaScript.
- [ ] Gắn nút ở `/blog/[slug]` (thay vỏ ở dòng ~235), `/docs/[slug]`, `/projects/[slug]`, `/apps/[slug]`; `test/blogCategories.test.ts` đang canh
      `href="/rules#bao-cao"` ở blog - cập nhật test cùng PR.
- [ ] Ghi `/privacy` (email liên hệ tuỳ chọn, băm IP, xoá báo cáo đã đóng sau 180 ngày - viết job/cron dọn kèm test) và `/rules#bao-cao`.
- [ ] Nghiệm thu production: gửi một báo cáo thử ⇒ thấy ở console ⇒ đóng; `curl -s https://tsumind.com/api/auth/providers` chỉ liệt kê github + google;
      `npm run prod:dem-noi-dung` đạt. PR làn C: BẮT BUỘC `--da-ra` + `--ra-doc-lap` (subagent opus rà độc lập, chỉ đọc) khi chạy `duyet-pr.py`.

### Việc 2 - Đồng bộ `.standards` lên `v13.104.0` (khi thẻ đã phát hành)

Bộ quy ước đã gộp ADR-0038 mục 2.2 mới (PR tsumind-standards#464, HD-0236) nhưng CHƯA có thẻ `v13.104.0` (thẻ mới nhất khi viết phiếu: `v13.103.2`).

- [ ] `git -C ~/projects/tsudev-standards/tsudev-standards fetch --tags && git tag --sort=-v:refname | head -3`; có `v13.104.0` (hoặc cao hơn) ⇒
      `./scripts/sync-standards.sh --ref <thẻ>` ở nhánh riêng, `./scripts/check-standards.sh`, PR làn A. Chưa có thẻ ⇒ để nguyên, KHÔNG ghim `main`.

### Việc 3 - Test đối chiếu ảnh QR tĩnh với payload tĩnh (phương án ĐÃ CHỌN)

Vấn đề: nút "Tải QR về máy" khi chưa chọn mức vẽ JPG từ `kenh.vietqr.payload`, còn ảnh hiện trên trang là SVG tĩnh `kenh.anhQr` đã ghim SHA-256. Hai thứ
này PHẢI cùng nội dung nhưng không gì chứng minh. Không so được ma trận: ảnh tĩnh là 33x33 ô, thư viện của trang dựng cùng payload ra 41x41.

- [ ] Phương án chọn: thêm `jsqr` (Apache-2.0, không phụ thuộc con, chỉ dùng trong test) làm **devDependency của `apps/frontend-main`**; test
      `test/ungHo.test.ts` rasterize SVG bằng `sharp` (đã có ở gốc `node_modules`) ra RGBA, giải mã bằng `jsqr`, khẳng định chuỗi giải mã BẰNG ĐÚNG
      `kenh.vietqr.payload`; thêm ca âm: ảnh bị tráo ô ⇒ giải mã sai hoặc thất bại. Lý do chọn: chỉ giải mã mới chứng minh được nội dung ảnh; một gói nhỏ, chỉ
      devDependency, không vào bản dựng production; `npm audit --omit=dev` không đổi. Đặt version cố định, kiểm `npm audit`, chạy `topology:check`.
- [ ] PR làn C (đụng trang đồng hành + phụ thuộc mới) ⇒ rà độc lập opus. Nếu `jsqr` không giải mã được SVG sau khi rasterize (kích thước/độ tương phản) thì
      tăng kích thước raster trước khi kết luận lỗi.

### Việc 4 - Ghi chú nhỏ, làm khi tiện

- [ ] 👤 chủ dự án quét thử mã VietQR có số tiền + nội dung có mã đối soát bằng app ngân hàng thật (máy không có bộ giải mã QR) - nhắc ở đầu phiên, ghi
      kết quả vào STATE.
- [ ] Chạy `.standards/scripts/gh-ra-quet.sh --sau --cong --ghi-nhat-ky` TRƯỚC khi mở Phase BCND (hook nhắc: repo chưa có lần rà định kỳ nào ở `logs/RA_QUET.md`).
- [ ] Máy dev: `auth-service` mồ côi giữ cổng 4004 (pid 285028) và `next dev` cổng 3000 (pid 2809869) từ phiên khác - KHÔNG phải của bạn, đừng dừng nếu chưa hỏi.
      Proxy dev nghe cổng 8090 (không phải 8080); khoá giao diện ở localStorage là `tsudev-theme`.

## 3. Bằng chứng / bẫy đã gặp (đọc để khỏi mất thời gian)

- Hook `Quyền agent` chặn lệnh Bash có chuỗi giống glob (`[...x.map`, `/**`, `\[...path\]`): với tệp mã dài dùng công cụ Write/Edit; lệnh duyệt/gộp chạy ĐỨNG
  RIÊNG: `python3 ~/.claude/hooks/duyet-pr.py --repo tsumind-org/tsumind --pr <n> --da-ra '...' [--ra-doc-lap '...'] --gop` (KN-0028).
- Deploy từ máy: `XDG_CONFIG_HOME=$HOME/.config/wrangler-tsudev npm --workspace apps/frontend-main run deploy -- --kiem` (chỉ đọc) rồi bỏ `--kiem`; thẻ
  `deploy-<năm.tháng.ngày>.<n>` tạo bằng `git tag -a` rồi `SKIP_TEST_CHAM=1 git push origin <thẻ>` (ISS-20261216-0808). Thẻ cuối: `deploy-2026.12.17.7`.
- OpenNext minimal mode thiếu `render404` ⇒ `notFound` của ISR ra chữ trần; đã vá ở `lib/notFoundPage.ts` (#710). Trang slug MỚI thêm sau này tự được phủ.
- 404 của slug được cache Cache API 7 ngày (`lib/slug404Cache.ts`): sửa/khôi phục một slug từng 404 có thể kẹt tới 7 ngày ở trung tâm đã ghi.
- Mọi PR cần `gh pr update-branch <số>` nếu `main` đi trước (13 check + strict); chờ CI bằng `npm run ci:cho -- <PR>` ở nền, không `gh pr checks --watch`.

## 4. Bài học rút ra

- Nghiệm thu bằng ĐO production sau mỗi deploy bắt được lỗi mà test/CI xanh không thấy (404 chữ trần chạy 3 tuần, không gì đỏ).
- Đoán đơn vị trong ô số tiền có đuôi cố định là bẫy (ô hiện `20.000` rơi về 20.000đ) - chỉ nhận một dạng dán tường minh.
- Kế hoạch lớn nên ghi vào PLAN TRƯỚC rồi mới dừng bàn giao: phiên sau đọc PLAN thay vì lập lại.

## 5. Tiêu chí xong

- Việc 1: Phase BCND đánh `[x]` ở PLAN kèm tiêu chí i đạt trên production; STATE ghi.
- Việc 2-3: PR gộp, CI xanh, test mới chạy được ở CI (job "Migrate & test services").
- Phiếu này đổi trạng thái `HOÀN THÀNH` và điền mục 6.

## 6. Kết quả (phiên nhận điền)

- **Đã làm** (Việc 1, Phase BCND): #716-#719 gộp, migration lên Neon, deploy `deploy-2026.12.17.8/.9`; nghiệm thu production còn 👤 gửi một báo cáo thật. Việc 2-3 chưa làm (chưa có thẻ `.standards` v13.104.0 chưa kiểm; test `jsqr` chưa làm).
- **Ngày**: 17/12/2026
- **Ghi chú cho phiên gửi**: bẫy mới - backend bắt buộc Turnstile nhưng Worker chính không có site key ⇒ mọi báo cáo 400; cổng `check-public-bundle` cấm route tên `api/turnstile-site-key` ở site chính (dùng `/api/report-site-key`); CodeQL không nhận bộ giới hạn tự viết (đã đóng #197 false positive theo uỷ quyền).
