# PHIẾU BÀN GIAO - Đổi giấy phép AGPL-3.0 và việc còn lại sau phiên 24/12/2026

- **Mã phiếu**: BG-0029
- **Từ**: phiên 24/12/2026 (ngữ cảnh đã dài) - **Đến**: phiên kế tiếp của `tsumind-org/tsumind`
- **Thời điểm**: 24/12/2026
- **Trạng thái**: ĐÓNG 24/12/2026
- **Ưu tiên / hạn**: việc 1 có hạn 31/01/2027 (HD-0248); các việc sau không có hạn riêng

## 1. Bối cảnh

Yêu cầu của chủ dự án: làm tiếp các task/phase theo `docs/PLAN.md`, bám sát kế hoạch. Ngày 24/12/2026 chủ dự án uỷ quyền cho agent tự làm các bước cần
thiết tới khi xong mà không hỏi lại, tự chọn phương án phù hợp nhất, gồm duyệt, gộp PR, deploy và push. Phiên này không sửa quyền hay hook nào: PR đi qua
`python3 ~/.claude/hooks/duyet-pr.py`.

Hiện trạng khi viết phiếu: `main` = `b2c97606`, CI xanh, trùng production `deploy-2026.12.24.9` (ba app); backend Render chạy `ce982220` (#793 không
đổi backend). Không PR nào mở. Phiếu này nằm ở PR riêng, chỉ có tài liệu.

Đã xong trong phiên:

| PR   | Nội dung                                                                                                                |
| ---- | ----------------------------------------------------------------------------------------------------------------------- |
| #789 | Thẻ Tsu Guard (phiên khác gộp), phiên này deploy và đo                                                                  |
| #791 | Bộ quy ước v13.145.1                                                                                                    |
| #792 | P8 tự tải dữ liệu cá nhân ở `id.` (`services/auth-service/src/accountExport.ts`); khoá ký TsuTramon (WEB-0051); HD-0241 |
| #793 | Proxy `account/*` của `id.` và `console.` chuyển IP, quốc gia, trình duyệt thật (`callerHeaders` ở `lib/clientIp.ts`)   |

#790 đóng vì nội dung đã vào #792. P7 huỷ (Blog đã gỡ), P9 đã có sẵn (đo header production). Phase TK1 bước 5, 6 đo xong. Cảnh báo CodeQL #243 đóng là báo
nhầm: route đã có `directLimit`, `accountLimit`, `consoleRateLimit`, CodeQL không nhận bộ giới hạn tự viết.

## 2. Việc cụ thể

### Việc 1 - Đổi giấy phép sang AGPL-3.0-only (HD-0248 mục 2, hai ô cuối; làn C)

Xong 24/12/2026 (HD-0248). Số đo lúc bắt đầu:

- Trường `license` chỉ có ở `package.json:124` (`Apache-2.0`); `packages/trust-crypto/Cargo.toml` không khai.
- Các chỗ khác nhắc Apache cần xem khi đổi: `README.md`, `CONTRIBUTING.md:26`, `AGENTS.md` (B.1b), `TRADEMARKS.md`, `docs/ban-quyen.md`,
  `docs/best-practices.md` và `.json`. Không phải giấy phép của repo này: `ecosystem.ts:392` (sound-db), `schema.prisma:676` (chú thích ví dụ).
- Quy định duyệt đang lệch nhau: `AGENTS.md` B.1b (theo ADR-0023) ghi PR chạm giấy phép phải chủ dự án duyệt tay; ADR-0024 (05/12/2026) thay điều đó,
  agent duyệt và gộp qua công cụ duyệt với `--da-ra` và `--ra-doc-lap`. B.1b chưa được cập nhật.
- `config/ban-quyen.json` có dấu hiệu "Licensed under the Apache License"; tệp này và `LICENSE`, `NOTICE`, `TRADEMARKS.md` đều do cổng bản quyền canh.
- Tác giả commit: các danh tính của chủ dự án và `dependabot[bot]`. `b4djl1h` (9 commit, tháng 8/2026) là tài khoản của hệ, `tsudev-fuji` là máy cũ.

Còn phải làm:

- [x] Kiểm phụ thuộc production tương thích AGPL-3.0 và tài sản bên thứ ba (phông OFL giữ giấy phép riêng)
- [x] `LICENSE` nguyên văn AGPL-3.0; `NOTICE` theo mẫu của `tsumind-standards` (nội dung bắt buộc ghi ở phiếu HD-0248)
- [x] Đổi trường `license` và các chỗ nhắc giấy phép của repo này
- [x] Mở PR, rà độc lập, duyệt và gộp theo ADR-0024; cập nhật B.1b cho khớp

### Việc 2 - Siêu dữ liệu gói trỏ website (HD-0248)

- [x] `homepage`, `PackageUrl`, `PublisherUrl`, `ReleaseNotesUrl` trỏ website. Đã đo: `scripts/he-sinh-thai/metadata.json` còn trống `homepage` ở
      `tsumind-ui-flutter` và `tsufiles-assets`, các mục khác đã trỏ `tsumind.com` hoặc tên miền con. Tệp này do cổng bản quyền canh.

### Việc 3 - Đối chiếu phiếu cũ còn ghi MỞ

- [x] (24/12/2026) Đối chiếu 48 phiếu với mã và production: đóng 38, giữ mở 10. Lý do ghi ngay trong từng phiếu.

Còn MỞ, xếp theo việc agent làm được trước:

| Phiếu               | Còn thiếu                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 20261126-CTX1       | `CLAUDE.md` 391 dòng, chưa có `.claude/rules/`                                                                               |
| 20261202-NB1R       | chưa có `network-egress.json`                                                                                                |
| 20261203-HH1-tsudev | chưa có mục Kế hoạch huy hiệu ở `docs/PLAN.md`; hồ sơ OpenSSF 16731 còn ghi `tsudev.com` và Apache-2.0, cần đăng nhập để sửa |
| 20261203-XD4R       | `data-product` còn là `tsudev`; PLAN ghi chờ chủ dự án chọn màu                                                              |
| 20261204_HD-0007    | theo Phase TM7b ở `docs/PLAN.md`                                                                                             |
| 20261205_HD-0027    | phiếu con của tsutramon đã đóng; qulythuchi, sound-db, tsucwico, tsuswico còn MỞ                                             |
| 20261205_HD-0029    | tsudisk, tsutmylink xong; tsucwico chờ phát hành, tsuguard chưa điền kết quả                                                 |
| 20261205_XD-0017    | máy chủ OIDC vẫn nhận client `tsudisk`; chưa có thông báo ở `/privacy`                                                       |
| 20261210_HD-0171    | `check-logo-nen.py` báo 9 logo chạm mép hoặc nhỏ hơn 512 px; chưa rà là lỗi thật hay tệp xuất cỡ nhỏ                         |
| 20261215_HD-0217    | winget chưa có `tsumind.*` (đo 24/12/2026)                                                                                   |

### Việc đang chờ bên ngoài

- **301 cho `tsudev.com/oidc/*` và `/api/me/entitlements`** (HD-0027, TM11): phiên `tsutramon` báo bản 26.12.0101 trở về trước còn gọi, Windows 32-bit dừng ở
  bản đó. Điều kiện họ nêu: lưu lượng đo được về 0.
- **TK2b, TK2c** (deploy qua CI, tách role Neon): cần chủ dự án tạo token và Environment.
- **Tên gói Linux** (HD-0217, TK1-b): việc nằm ở repo `linux-packages`.
- ✅ (24/12/2026) Chủ dự án tải được dữ liệu ở `id.`; tệp đủ các mục, không có trường bí mật nào. 👤 Còn: xem dòng nhật ký bảo mật có đúng IP không.
- ✅ T20: PAT GitHub lộ trong lịch sử `xanuicam/ubnd` đã hết hiệu lực (24/12/2026: GitHub API trả 401 "Bad credentials"; chủ dự án cũng không còn thấy mã trong danh sách).
- ✅ Token GitGuardian cấp ngày 15/11/2026: chủ dự án không thấy trong bảng điều khiển (24/12/2026). Giá trị đưa hôm đó là ID, không phải khoá API (phiếu 20261114-02).
- 👤 Gửi một báo cáo nội dung thật rồi xem nó hiện ở console (nghiệm thu Phase BCND). Lần thử 24/12/2026 không thấy nút: nút chỉ hiện khi ứng dụng có dự án công khai trong DB, mà chưa có dự án nào. Đã sửa: mọi trang ứng dụng và hồ sơ đều có nút; thử lại sau deploy.
- Ba mục còn mở ở Phase TK2c, `docs/PLAN.md` (phiếu 20261203-HD7W, ĐANG LÀM).
- ✅ `TURNSTILE_REQUIRED=1` đã đặt ở Render (chủ dự án, 24/12/2026), backend khởi động đạt. 👤 Còn: luật giới hạn tần suất ở Cloudflare cho `/api/auth/*`.
- ✅ (24/12/2026) Đề nghị gửi ở `tsumind.com/hop-tac` tới được `contact@tsumind.com` (chủ dự án thử).

## 3. Bằng chứng

- Production 24/12/2026: `/`, `/apps`, `/apps/guard`, `/team`, `/security`, `id./login`, `id./settings/privacy` đều 200; `console.` 302 sang Access; `/projects` 307
  sang `/apps` vì chưa có dự án công khai (đúng thiết kế); `prod:dem-noi-dung` đạt.
- Tệp khoá TsuTramon tải từ production khớp SHA-256, `kiem-lien-tuc-khoa.py` thoát 0.
- #792: subagent opus rà hai lượt, lượt hai ĐẠT ở `eec4fb95`. Phần nhập từ #790 sau đó, và #793, chỉ có agent chính tự rà.
- Rà sâu 14:10 24/12 ghi 2 vi phạm: gitleaks (khoá giả của test, trên nhánh cũ) đã hết sau khi xoá nhánh, quét lại toàn lịch sử 0; `tsuguard` chưa có bản
  Linux nên không chạy được (XD-0082 của bộ quy ước). Máy cũng thiếu `cargo-audit`. Chưa chạy lại lượt rà có ghi nhật ký.

Lỗ nhỏ còn lại của tính năng tải dữ liệu (lượt rà xếp mức thấp):

- Tài khoản không mật khẩu, chưa bật TOTP chỉ gõ lại tên đăng nhập là tải được. Agent chọn giữ vậy và đã báo chủ dự án, chưa có trả lời.
- Trần 3 lượt/ngày tính theo ngày UTC và trừ lượt trước khi dựng tệp.
- Chưa có test cho `emailAliases`, `connectedApps`, `appInstallations`, phiên đã thu hồi.
- `StepUpDialog.tsx`: mất mạng lúc gửi mã TOTP thì nút xác nhận kẹt, nút Huỷ vẫn thoát được (có từ trước).

## 4. Bài học rút ra

- Deploy: `XDG_CONFIG_HOME=$HOME/.config/wrangler-tsudev npm --workspace apps/<app> run deploy`. Thiếu biến này thì báo chưa đăng nhập. Đổi backend thì chờ Render
  xong (`gh api repos/tsumind-org/tsumind/deployments`) rồi mới deploy app dùng nó.
- `npm run naming:check` chạy trong CI nhưng `pre-push` không bắt được: #790 đỏ vì viết "Tsu Tramon" (đúng là `TsuTramon`). Tệp khoá đã ký nhắc tên cũ thì
  thêm một dòng vào `allowlist-legacy.txt`, không sửa tệp.
- Hàng đợi CI có lúc hơn một giờ. `main` đòi PR cập nhật trước khi gộp, nên dồn việc nhỏ vào một PR đỡ chờ hơn.
- `duyet-pr.py` phải chạy đứng riêng một lệnh. Hook quyền còn hiểu nhầm chú thích JSDoc trong heredoc và bộ lọc jq có dấu ngoặc vuông là glob: ghi tệp bằng
  công cụ Write, viết lại bộ lọc.
- Máy không có `.env`: test auth cần `DATABASE_URL` trỏ Postgres dev ở cổng 5433 (giá trị ở `.env.example`).
- `tsu-phieu` không có trong PATH: `python3 -I .standards/scripts/tsu-phieu.py moi <LOAI> <chu-de> --repo <đường dẫn repo> --tao`.

## 6. Tiêu chí xong

- PR đổi giấy phép đã gộp, HD-0248 đóng; các phiếu cũ đã đối chiếu xong hoặc ghi rõ phần còn lại.

## 7. Kết quả (phiên nhận điền)

- 24/12/2026: việc 1, 2 xong ở #795; việc 3 xong, 10 phiếu còn mở nêu ở mục 2.
