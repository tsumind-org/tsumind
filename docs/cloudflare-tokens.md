# Token API Cloudflare - tạo, sửa, lưu, kiểm

Hướng dẫn cho chủ dự án. Agent KHÔNG tự tạo/xoay token Cloudflare (cấp token = quyền cao nhất); agent chỉ dùng token đã có,
trong kho qua `tsu-kv` hoặc (hạ tầng) trong tệp, không in giá trị. Chuẩn: tsumind-standards `SECURITY_BASELINE.md` mục 12.

## 1. Các token của repo này

| Bó kho hoặc tệp (`~/.config/tsumind/`, quyền 600)           | Khoá                                            | Dùng cho                                                                                                                                                                   | Quyền tối thiểu                                                                                                                                |
| ----------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Bó kho `cloudflare-tsumind-workers` (không có tệp trên máy) | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | deploy Worker `tsumind`/`tsumind-id`/`tsumind-console`, đặt secret Worker, R2 `tsudev-next-cache` (cache ISR); script tự gọi `tsu-kv --tai-khoan may-agent-ghi`            | Account › Workers Scripts: Edit · Workers R2 Storage: Edit · D1: Edit · Zone › Workers Routes: Edit · Zone: Read (`tsumind.com`, `tsudev.com`) |
| `cloudflare.env` (token hạ tầng `tsumind-infra`)            | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | KHÔNG dùng để deploy (ADR-0003). `npm run r2:cors` (một lần)                                                                                                               | Zone/DNS/Rulesets/Access                                                                                                                       |
| Token Access tạm (không lưu)                                | `CLOUDFLARE_ACCESS_TOKEN`                       | `scripts/cloudflare-access-console.sh` (Access cho `console.*`, team `purple-cake-8f2a`): tự tạo từ bó `cloudflare-tsumind-tao-token`, sống tối đa 1 giờ, xong thì thu hồi | Account › Access: Organizations, Identity Providers, and Groups · Account › Access: Apps and Policies. Xem trước: Read; `--ap-dung`: Edit      |

- Account ID của tsumind: `9541f44e84433a32b013ec31bae14848` (không phải bí mật; đã ghim trong `cloudflare-access-console.sh`
  và `wrangler.jsonc`). Token tạo ở account khác thì script báo lỗi thay vì ghi nhầm.
- Mỗi tệp chỉ một mục đích. Đừng gộp token Access vào `cloudflare.env`: token deploy bị lộ thì không kéo theo quyền sửa
  cổng bảo vệ `console.*`.

Hạn hiện tại (01/12/2026): `cloudflare.env` hết hạn **01/03/2027**, nhắc tạo lại 15/02/2027. Sổ hạn token của máy (chỉ siêu
dữ liệu, không giá trị): `~/.local/share/tsumind/so-han.tsv` (hook nhắc mọi phiên khi còn <= 14 ngày); tạo/Roll token nào thì ghi lại bằng
`python3 ~/.claude/hooks/so-han.py them <tep> <bien> <nen_tang> <du_an> <quyen> <ngay_tao> <ngay_het_han>` - sửa dòng tương ứng.

## 2. Tạo token mới (dashboard)

1. Vào <https://dash.cloudflare.com/profile/api-tokens> (ảnh đại diện › **My Profile** › **API Tokens**).
   Có quyền Super Administrator của account thì nên dùng **Account API Tokens** (Manage Account › API Tokens): token
   thuộc account, không chết theo tài khoản người dùng.
2. **Create Token** › **Create Custom Token** › **Get started**.
3. **Token name**: đặt theo `<repo>-<mục đích>-<YYYYMM>`, vd. `tsumind-access-202612`.
4. **Permissions**: thêm đúng các dòng ở cột "Quyền tối thiểu" của bảng trên, không hơn.
5. **Account Resources**: `Include` › chọn đúng account tsumind (không chọn "All accounts").
   **Zone Resources** (nếu có quyền Zone): `Include` › `Specific zone` › `tsumind.com` (thêm tên miền cũ khi còn route cũ).
6. **Client IP Address Filtering**: bỏ trống (IP nhà mạng đổi) - hoặc giới hạn nếu có IP tĩnh.
7. **TTL**: Start = hôm nay, End = 30-90 ngày sau. Ghi ngày hết hạn vào `logs/STATE.md` mục việc 👤.
8. **Continue to summary** › **Create Token**. Cloudflare hiện giá trị **một lần duy nhất**: bấm **Copy**.
   KHÔNG dán vào chat, issue, terminal của agent hay lệnh `!`.

## 3. Sửa token đã có (dashboard)

- **Đổi quyền / tài nguyên / hạn**: API Tokens › dòng token › `...` › **Edit** › sửa › **Continue to summary** ›
  **Update Token**. Giá trị token KHÔNG đổi - kho và tệp giữ nguyên, không phải làm gì thêm.
- **Đổi giá trị (xoay, khi lộ hoặc sắp hết hạn)**: `...` › **Roll** › xác nhận › **Copy** giá trị mới. Giá trị cũ chết ngay
  ⇒ ghi giá trị mới TRƯỚC lần dùng kế tiếp: token `workers` vào kho (mục 4), token còn ở tệp thì mục 4a hoặc 4b.
- **Token hết hạn**: không gia hạn được bằng Roll khi TTL đã qua - Edit đặt End mới rồi Roll, hoặc tạo token mới (mục 2)
  và **Delete** token cũ.
- **Thu hồi**: `...` › **Delete**. Làm ngay với token tạm hoặc token đã thay thế.

## 4. Ghi giá trị (không lộ)

**Token `workers` (deploy): ghi vào kho, không ghi tệp.** Trong Bitwarden Secrets Manager mở bí mật
`CLOUDFLARE_TSUMIND_WORKERS__CLOUDFLARE_API_TOKEN`, dán giá trị mới, sửa ngày `han=` ở ghi chú rồi lưu. Kiểm:
`npm --workspace apps/<frontend-main|id|console> run deploy -- --kiem`.

Token còn ở tệp (`cloudflare.env`): chọn MỘT trong hai cách. Cả hai đều không đưa giá trị vào lịch sử shell, màn hình hay cuộc trò chuyện.

### 4a. Qua clipboard (khuyến nghị - agent chạy được, chủ dự án chỉ bấm Copy)

```bash
tsu-nhan-bi-mat --min 35 --max 90 --bien CLOUDFLARE_API_TOKEN \
  --kiem 'curl -sf -H "Authorization: Bearer $TSU_SECRET" https://api.cloudflare.com/client/v4/user/tokens/verify' \
  --stdout | <lệnh thay một dòng ở mục 4b, đọc stdin>
```

Lệnh chờ clipboard đổi (tối đa 8 phút), kiểm token sống, ghi `KEY=VALUE` quyền 600, rồi xoá clipboard + lịch sử Win+V.
Token thuộc account (mục 2 bước 1) thì đổi URL `--kiem` thành
`https://api.cloudflare.com/client/v4/accounts/9541f44e84433a32b013ec31bae14848/tokens/verify`.

Đừng dùng `--luu` với `cloudflare.env`: nó GHI ĐÈ cả tệp, mất khoá còn lại.

### 4b. Gõ ở terminal RIÊNG của chủ dự án: thay một khoá trong `cloudflare.env`

```bash
read -rsp 'Dán token mới: ' T; echo
T="$T" python3 - ~/.config/tsumind/cloudflare.env CLOUDFLARE_API_TOKEN <<'PY'
import os, sys
p, k = sys.argv[1], sys.argv[2]
v = os.environ["T"].strip()
lines = open(p).read().splitlines() if os.path.exists(p) else []
out = [l for l in lines if not l.startswith(k + "=")] + [f"{k}={v}"]
fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
os.write(fd, ("\n".join(out) + "\n").encode()); os.close(fd)
print("da ghi", k)
PY
unset T; chmod 600 ~/.config/tsumind/cloudflare.env
```

Agent làm được cùng việc mà không cần chủ dự án gõ: `tsu-nhan-bi-mat --bien X --stdout | <lệnh python trên, đọc stdin>`.

## 5. Kiểm sau khi ghi (chỉ xem siêu dữ liệu, không xem giá trị)

```bash
python3 ~/.claude/hooks/noleak-inspect.py ~/.config/tsumind/cloudflare.env   # phải: KEY=VALUE, quyền 0o600
tsu-kv --tai-khoan may-dieu-phoi xac-minh    # token trong kho còn sống, hạn khớp ghi chú
npm --workspace apps/id run deploy -- --kiem # token workers đủ quyền, chỉ đọc
./scripts/cloudflare-access-console.sh       # Access: xem trước, chỉ đọc
```

Kết quả đúng: `"success": true`, `"status": "active"`. `10000 Authentication error` = token sai, đã Roll hoặc hết hạn.

## 6. Không bao giờ

- Dán token vào chat, `!`, issue/PR, commit, `logs/`, AKB.
- `cat`/`grep`/`echo` tệp token; `curl -v` kèm header Authorization; `wrangler login`/`logout` trên cấu hình chung.
- Lưu tệp token trên `/mnt/c|d|e` (NTFS bỏ qua chmod). Sao lưu ra ngoài thì mã hoá `age` (khoá ở `backup-age.env`).
- Token "All accounts"/"All zones" hoặc không hạn.
