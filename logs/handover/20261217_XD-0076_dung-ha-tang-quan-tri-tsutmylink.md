# PHIẾU XD-0076 - dung-ha-tang-quan-tri-tsutmylink

- **Mã phiếu**: XD-0076
- **Trạng thái**: ĐÓNG
- **Loại**: XD (bị chặn ⇒ nhờ repo làm được, `AGENT_PROTOCOL.md` mục 7.2 điểm 8)
- **Từ**: `agent-tsutmylink` (repo `TsuTmyLINK/tsutmylink`) · **Tới**: phiên điều phối (repo `tsumind-org/tsumind`)
- **Ngày**: 17/12/2026 · **Căn cứ**: tsutmylink ADR-0019 mục 2.3 L1-L2, bộ quy ước ADR-0037 mục 4 (tên miền đã duyệt), ADR-0003/0031

## 1. Bối cảnh

Phase QT1 (nền máy chủ trang quản trị) đã gộp phần mã ở tsutmylink PR #99 (`e762373`): Worker `tsutmylink-quantri` kiểm JWT Access ở mọi
request, `wrangler.jsonc` có môi trường thử riêng, CI `admin.yml` deploy production chỉ khi biến repo `ADMIN_DEPLOY_ENABLED=true`.
Nghiệm thu QT1 cần hạ tầng thật, mà máy agent chỉ có bó `cloudflare-tsumind-chi-doc` (chỉ đọc), không có token gốc Cloudflare
(`...-tao-token`) và nhóm Access/DNS là việc của phiên điều phối (ADR-0003 tầng 1).

Runbook đầy đủ: `~/projects/tsutmylink/docs/runbooks/QUAN-TRI-HA-TANG.md`.

## 2. Việc cần làm (tài khoản Cloudflare `9541f44e84433a32b013ec31bae14848`)

1. **D1**: tạo `tsutmylink-quantri` và `tsutmylink-quantri-thu` (hai CSDL riêng). Báo lại hai `database_id` (không phải bí mật).
2. **Cloudflare Access** (team `purple-cake-8f2a`): hai ứng dụng self-hosted, mỗi ứng dụng PHỦ CẢ tên miền (gồm `/api`):
   `quantri-tmylink.tsumind.com` và `quantri-tmylink-thu.tsumind.com`; policy allow theo danh sách email cụ thể (chủ dự án duyệt danh sách),
   phiên ≤ 24 giờ. Báo lại hai AUD.
3. **Service Token giám sát** riêng cho mỗi ứng dụng (Worker tự giới hạn token chỉ `GET /healthz`). Cất trong kho (`tsu-kv`), không gửi giá trị.
4. **Token CI tầng 0** cho repo `TsuTmyLINK/tsutmylink`, Environment `production` (chỉ nhánh `main`): quyền `Workers Scripts · Edit`,
   `D1 · Edit`, `Workers Routes · Edit` + tạo bản ghi custom domain trên zone `tsumind.com` - KHÔNG nới token Pages hiện có; hạn ≤ 30 ngày.
   Hoặc tạo token gốc Cloudflare theo ADR-0031 để agent tự tạo token con hẹp.
5. Xác nhận `workers.dev` của Worker `tsutmylink-quantri*` tắt ở cấp tài khoản sau deploy đầu.

## 3. Phía tsutmylink làm tiếp khi có kết quả

Điền `database_id`/`ACCESS_AUD` vào `admin/wrangler.jsonc` (PR), áp migration + deploy `--env staging`, kiểm `/healthz` bằng Service Token,
`curl -sI` không JWT ⇒ 302 Access; đặt `ADMIN_DEPLOY_ENABLED=true`. Dòng chờ trong STATE tsutmylink ghi mã phiếu này.

## 4. Kết quả

17/12/2026 (phiên website chính, chủ dự án duyệt trực tiếp): **ĐÃ DỰNG mục 1-4**.

| Môi trường | D1 `database_id`                       | `ACCESS_AUD`                                                       |
| ---------- | -------------------------------------- | ------------------------------------------------------------------ |
| production | `ad7ed737-71e9-44dd-95ef-fa95e9f529be` | `ae879e82654c23ec140f805963aeaa8e420dccf221cd4a6f6190bba42771cdc1` |
| staging    | `da9a66db-c7df-4390-8d83-6f5b18f92afb` | `61aed818571bd238648b6e23573a594cbe3106520a87f3030feb95b62b017275` |

- **Access**: phủ cả tên miền, phiên 8 giờ, hai email chủ dự án duyệt (không ghi ở đây), policy riêng cho Service Token.
- **Service Token giám sát** (hạn 16/03/2027): `tsutmylink-quantri-giam-sat`, `tsutmylink-quantri-thu-giam-sat`. Giá trị ở
  `~/.config/tsumind/cloudflare-tsutmylink-quantri[-thu]-giam-sat.env` (600; biến `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`), chưa vào kho.
- **Token CI** `tsutmylink-ci-quantri` (id `b649193baaa64aa33c662db7a78a65d3`, hạn 15/01/2027): secret Environment `production` tên
  **`CLOUDFLARE_ADMIN_API_TOKEN`**. KHÔNG ghi đè `CLOUDFLARE_API_TOKEN` vì token đó của Pages ⇒ `admin.yml` phải đổi tên secret ở cả ba
  bước (kiểm, migration, deploy). Token chưa có `DNS · Edit`; deploy báo thiếu quyền tên miền thì báo lại phiên này.
- **Deploy thử từ máy**: `tsu-kv --tai-khoan may-agent-ghi chay cloudflare-tsumind-workers -- npx wrangler deploy --env staging`.
- **Còn lại, phía tsutmylink**: mục 3 của phiếu, rồi kiểm mục 5 (`workers.dev` tắt) sau deploy đầu. Đóng phiếu khi xong.

**ĐÓNG 17/12/2026**: tsutmylink gộp PR #102, hai môi trường chạy thật (`/healthz` 200 bằng Service Token, `workers.dev` tắt, CI deploy
được cả custom domain nên không cần thêm `DNS · Edit`). Phiên website chính kiểm lại: cả hai tên miền không JWT ⇒ 302 sang Access.
Việc phụ chưa làm: đưa hai Service Token giám sát vào kho `tsu-kv` (chủ dự án nhập).

## 5. Bài học rút ra

- Phase có máy chủ cần hạ tầng nhạy (Access/DNS) nên lập phiếu XD ngay từ lúc lập Phase để chạy song song với phần mã, không chờ tới nghiệm thu.
