# SỔ TAY DỰNG LẠI MÁY CHÍNH SAU MẤT Ổ - agent và chủ dự án TsuMIND (v1.1.0)

| Mục | Nội dung |
| --- | --- |
| **Phiên bản** | 1.1.0 (22/12/2026, bộ quy ước v13.117.0) |
| **Nguồn** | ADR-0042 mục 2.8; lần dựng lại thật 22/12/2026 sau sự cố SSD (LM-078..097, PC-053..060, KN-0069) |
| **Liên quan** | ADR-0040 (sao lưu LM), `SECURITY_BASELINE.md` 12.1, 12.9, 12.12, 12.13, `AGENT_PROTOCOL.md` 7.2 + 7.4, `PROJECTS_LAYOUT.md` |
| **Mục tiêu** | RTO <= 4 giờ; không mất nhánh/việc dở nào còn trong snapshot; không lộ bí mật; không xung đột với GitHub |

Đọc hết một lượt trước khi làm. Mỗi bước có dòng **Xong khi**; chưa đạt thì không sang bước kế. Bước gắn 👤 do chủ dự án làm (agent soạn sẵn lệnh, không làm thay).

## 1. Thứ tự và phân vai

| # | Bước | Ai | Xong khi |
| --- | --- | --- | --- |
| 0 | Máy không boot: cứu hộ PXE + chẩn đoán ổ chỉ đọc (mục 10, 11) | 👤 + phiên LM | có số đo mốc; quyết định thay ổ/dùng tạm |
| 1 | Cài Windows (UEFI + GPT, mục 12), WSL2 Ubuntu (mục 14), đặt IP cáp LAN `192.168.77.1/24` | 👤 | `ping 192.168.77.2` < 1 ms |
| 2 | BitLocker + cất khoá khôi phục ngoài máy (`SECURITY_BASELINE.md` 12.13 điểm 2) | 👤 | khoá có ở tài khoản Microsoft và giấy/kho bí mật |
| 3 | Nối lại kênh phiếu LM (mục 2) | agent + 👤 trên LM | `sftp tsumind-lm` liệt kê được `/phieu` |
| 4 | `gh auth login` hai tài khoản; active LUÔN là tài khoản vai trò `agent` (ADR-0005) | 👤 | `kiem-tai-khoan-may.sh` OK |
| 5 | Nạp bí mật vào kho (`tsu-kv dat-khoa`), gồm bó `saoluu-lm` | 👤 | `tsu-kv liet-ke --bo saoluu-lm` thấy 2 biến, đúng độ dài |
| 6 | Khôi phục snapshot cuối của máy cũ vào thư mục tạm (mục 3) | agent | `restic restore` xong, cỡ khớp `stats --mode restore-size` |
| 7 | Clone mọi repo từ GitHub, đối chiếu ref với kho gương LM (mục 4) | agent | khớp 100% ref |
| 8 | Đối chiếu snapshot với clone: cứu nhánh/việc dở (mục 5) | agent | mọi nhánh chưa gộp đã có `cuu/<ngay>-*` trên GitHub |
| 9 | Khôi phục phần ngoài git, giữ bố cục cũ (mục 6) | agent | hook, công cụ, đường dẫn cũ chạy được |
| 10 | Cài lại hook + mẫu quyền từ bộ quy ước (`cai-may.sh`, `ap-mau-quyen.py --ghi`) | 👤 | `cai-may.sh --kiem` không THIẾU/LỆCH |
| 11 | Lượt sao lưu đầu + bật lịch (mục 7) | agent | `trang-thai-sao-luu --ngan` mã 0, LM biên nhận snapshot |
| 12 | Gỡ đường vào dựng lúc cứu máy (mục 8) | agent + 👤 UAC | 3 lệnh kiểm đạt |
| 13 | Xoá thư mục khôi phục tạm (chứa bản sao `.env`), phiếu "HOÀN TẤT" đối chiếu đủ bảng việc | agent | không còn thư mục tạm; LM biên nhận đóng |

Trong lúc vẫn chạy trên ổ cũ/tạm: tối đa 2 phiên agent, không build nặng, không cài SDK/`node_modules` (ADR-0042 2.3).

## 2. Kênh phiếu LM (LK-0001)

1. Agent tạo khoá mới `ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_lm`, đưa **vân tay** (không đưa khoá riêng) cho chủ dự án.
2. 👤 Trên LM: chạy script cấp khoá bằng `sudo` (thêm `from=192.168.77.1`, chỉ SFTP chroot `/phieu`); sau khi kênh mới chạy thì chạy lại với `--go-cu` gỡ khoá cũ.
3. `~/.ssh/config`: `Host tsumind-lm`, `HostKeyAlias`, `IdentitiesOnly yes`, `UserKnownHostsFile ~/.ssh/known_hosts_lm`, `StrictHostKeyChecking yes`.
   Vân tay khoá host LM phải được LM xác nhận qua phiếu trước khi ghim.
4. Đăng phiếu nguyên tử: `put .<ten>.tmp` → `chmod 644 .<ten>.tmp` → `rename`. **`sftp put` giữ quyền tệp nguồn**: tệp 600 cục bộ lên kênh vẫn 600 và lượt tự động
   LM không đọc được. Tệp trạng thái (`SAOLUU_PC.md`) cũng vậy.
5. Bộ canh phiếu: timer `tsumind-canh-phieu-lm` (5 phút) báo Windows khi có phiếu LM mới.

## 3. Khôi phục snapshot

1. Restic: tải bản phát hành, đối chiếu `SHA256SUMS` trước khi chạy. Thiếu `bunzip2` thì giải nén bằng module `bz2` của Python.
2. Hai mật khẩu khác nhau, **đừng nhầm**: mật khẩu kho restic (`RESTIC_PASSWORD`, 40 ký tự) và mật khẩu htpasswd của rest-server (`REST_PASSWORD`, 17 ký tự).
   Script nhập tay phải nêu tên mục + độ dài mong đợi và báo riêng: `401` = sai htpasswd; "wrong password or no key found" = sai mật khẩu kho; hai giá trị trùng nhau = dán nhầm.
3. Đo trước: `restic stats --mode restore-size <id>`; đặt trần (ví dụ 40 GB). Khôi phục vào `~/khoi-phuc/<id>`, loại `node_modules`, `target`, `build`, `.dart_tool`,
   `.gradle`, `.cache`, `.venv`, `__pycache__`.
4. Thư mục khôi phục có thể chứa thư mục chỉ-đọc: xoá bằng `chmod -R u+w` rồi `rm -r`.

## 4. Clone và đối chiếu GitHub

1. Liệt kê repo của mọi org/tài khoản vai trò `agent`; bỏ fork cửa hàng (winget-pkgs), repo rỗng, repo lưu trữ, repo ngoài phạm vi vai trò.
2. Clone vào **đúng đường dẫn cũ** (hook và công cụ tham chiếu đường dẫn tuyệt đối); tên mới dùng symlink tương thích (`PROJECTS_LAYOUT.md` N6).
3. Xuất `git ls-remote` mọi repo ra TSV, gửi LM qua phiếu; LM so với kho gương. Đạt khi khớp 100% repo và ref.

## 5. Đối chiếu snapshot với clone (không mất việc dở)

1. Với mỗi repo trong snapshot: nhánh cục bộ không có trên GitHub ⇒ kiểm `gh pr list --head <nhanh> --state merged`. Có PR đã gộp ⇒ bỏ qua.
   Không có ⇒ đẩy thành `cuu/<YYYYMMDD>-<nhanh>`.
2. Cây làm việc bẩn/stash ⇒ commit trên nhánh tạm, đẩy `cuu/<YYYYMMDD>-wip-<repo>`. Quét `gitleaks` trước mọi lần đẩy; không đẩy `main`, không ép.
3. Dòng ` D` hàng loạt thường là nhiễu do thư mục bị loại khỏi sao lưu (`dist/`, bản build) - đối chiếu `loai-tru.txt` trước khi coi là mất.
4. Tệp chưa theo dõi (phiếu, ghi chú) chép vào clone **không ghi đè** (`cp --update=none`).
5. Repo tài khoản agent không đẩy được (UBND, khách, lưu trữ): chép nguyên trạng, báo chủ dự án.
6. Kiểm: `git ls-remote` thấy đủ nhánh `cuu/*`; ghi bảng từng repo vào thư mục nhật ký khôi phục (không chứa bí mật).

## 6. Phần ngoài git

- Khôi phục không ghi đè: `~/.local/bin`, `~/.local/share/tsumind`, `~/.config/tsumind` (chép, **không đọc**), `~/.ssh`, `~/tsumind-lien-may`, `~/agent-kb`,
  bộ nhớ dự án của Claude, `~/.claude/CLAUDE.md`, Desktop/Documents.
- **Không** khôi phục `~/.claude/settings.json`, `~/.claude/hooks`, tệp đăng nhập: cài lại từ bộ quy ước (bước 10) để không mang cấu hình quyền cũ/lệch.
- Symlink công cụ gãy (trỏ vào đường dẫn cũ): xoá link rồi cài lại; công cụ bị cấm chạy (ví dụ `git filter-repo`) thì không cài lại.
- Lịch sử phiên agent (vài GB) để lại trong snapshot: không chép về ổ đang yếu.

## 7. Sao lưu chạy lại

1. Lượt đầu: `backup $HOME` với hostname cũ, thẻ `cai-lai-<ngay>`, loại thư mục khôi phục tạm.
2. Ghi lại tệp mốc mà script đọc (`trang-thai-hang-ngay/dat-cuoi`, `snapshot-moi-nhat`) theo snapshot mới - mốc cũ làm timer báo trượt nhầm.
3. Ghi `SAOLUU_PC.md` (kèm dòng SMART, `chmod 644` trên kênh). Bật `tsumind-saoluu-lm.timer`; bí mật lấy qua `tsu-kv chay saoluu-lm -- ...` (không `bws` trực tiếp).
4. Đạt khi `trang-thai-sao-luu --ngan` mã 0 và LM thấy `POST /maychinh/snapshots/<id>` trong nhật ký rest-server.

## 8. Gỡ đường vào dựng lúc cứu máy

Lúc cứu máy (PXE, SystemRescue) có thể đã bật `sshd` Windows, thêm khoá, mở tường lửa - trái nguyên tắc một chiều LK-0001. WSL không có quyền admin Windows:
gom vào **một** script PowerShell, gọi `Start-Process -Verb RunAs -Wait`, 👤 bấm Yes ở UAC một lần, script ghi kết quả ra tệp để agent đọc. UAC bị huỷ thì không gọi lặp - hỏi lại chủ dự án.

Kiểm: `Get-Service sshd` = Stopped/Disabled; `Get-NetFirewallRule -Name OpenSSH-Server-In-TCP` Enabled = False; tệp `administrators_authorized_keys` không còn khoá cứu hộ;
`Get-NetTCPConnection -LocalPort 22 -State Listen` rỗng. Xoá tệp tạm cứu hộ (lưu một bản vào nhật ký khôi phục trước).

## 9. Bẫy của môi trường agent (đã gặp)

- Hook Zero Secret Exposure chặn `printenv`/`compgen -e`: kiểm biến bằng `[ -n "$X" ] && echo "co, dai ${#X}"`.
- Hook quyền chặn lệnh Bash chứa hai dấu sao liền nhau (in đậm markdown trong heredoc) vì giống glob: ghi tệp bằng công cụ ghi tệp thay vì heredoc.
- `sed` trên dòng có tên tệp khoá có thể bị chặn nhầm: sửa bằng công cụ sửa tệp.
- Phiếu: "XONG" theo tiêu chí của **phiếu giao** (bên nhận đọc/kiểm được), không theo việc mình đã ghi; phiếu "HOÀN TẤT" đối chiếu lại đủ bảng việc. Bộ xử lý LM chặn ở vòng 6:
  phần còn lại mở chủ đề mới vòng 1.
- Hook quyền còn báo nhầm `[...]` trong biểu thức `jq` và heredoc chỉ đọc có nhắc đường dẫn `~/.claude/...`: viết `map(...)` thay chỉ mục, ghi tệp bằng công cụ ghi tệp.
- Bộ kiểm tự động chặn script tự trích mật khẩu Wi-Fi hay tự bật `sshd` (coi là làm yếu giám sát): phần đó chủ dự án tự dán, `MUST NOT` tìm đường vòng (`SECURITY_BASELINE.md` 12.9).

## 10. Cứu hộ máy không boot được: PXE từ LM qua cáp trực tiếp (trước bước 1)

Chỉ dùng để **đọc** ổ và chẩn đoán; phiên có người trên LM làm, chủ dự án gõ `sudo`.

1. LM: `enp0s25` `192.168.77.2/24`; `dnsmasq` (DHCP `192.168.77.50-60` + TFTP, chạy `-u <người dùng>`); iPXE `undionly.kpxe` (Legacy) và `ipxe.efi` (UEFI);
   SystemRescue qua HTTP (`archiso_http_srv`, tệp `sysrescuecfg` YAML mang `authorized_keys`), kiểm SHA-512 của ISO. `ufw` chỉ mở trên cổng cáp, đóng khi xong.
2. Bẫy: iPXE `initrd <url> <tên>` bọc initrd vào cpio ⇒ kernel panic `unknown-block(0,0)`; đúng là `initrd --name <tên> <url>`.
3. Bẫy: `PXE-E51` = máy hỏi DHCP trước khi `dnsmasq` chạy - bật máy chủ trước rồi mới F12 → Onboard NIC.
4. Bẫy: khoá host SystemRescue đổi mỗi lần boot ⇒ `ssh-keygen -R <ip>` là bình thường, chỉ chấp nhận trên cáp trực tiếp.
5. Bẫy: `sudo` từ lệnh `!` của Claude Code không có TTY ⇒ `SUDO_ASKPASS=<script hộp thoại> sudo -A ...`; chủ dự án vẫn tự gõ mật khẩu.
6. **Gỡ khi xong** (LK-0001 một chiều): xoá khoá cứu hộ ở **cả hai** phía, tắt dịch vụ mở tạm, kiểm từ phía bên kia rằng cổng đã đóng (mục 8).

## 11. Chẩn đoán ổ trước khi quyết định

1. Chỉ đọc trước: SMART đủ trường (`Percentage Used`, lỗi thiết bị, UNC, tổng ghi), quét đọc toàn ổ ⇒ quyết định ⇒ mới ghi.
2. TRIM "deterministic zeroed" và đọc toàn số 0 ⇒ phần mềm không cứu được (chỉ phòng lab). Không tin `SMART PASSED`.
3. Ghi số đo làm **mốc** (22/12/2026: lỗi 30693, mòn 160%) để tác vụ SMART hằng ngày so về sau (`SECURITY_BASELINE.md` 12.13 điểm 1).

## 12. Cài lại Windows

1. UEFI + GPT; tài khoản cục bộ; giao diện tiếng Anh, chỉ định dạng ngày giờ Việt Nam.
2. Bẫy `autounattend.xml`: chốt ổ theo chỉ số ("Disk 0") có thể trúng USB cài đặt (ở UEFI, USB là Disk 0). Lọc theo bus (không USB) + dung lượng, hoặc cài tay.

## 13. Điều khiển Windows tạm thời từ LM (chỉ trong lúc dựng lại)

1. OpenSSH Server + `C:\ProgramData\ssh\administrators_authorized_keys` (chú thích khoá rõ, ví dụ `pxe-dell`); luật tường lửa giới hạn `-RemoteAddress 192.168.77.0/24`.
2. Bẫy: sau mỗi lần khởi động lại, hồ sơ mạng cáp về Public ⇒ cổng 22 bị chặn: `Set-NetConnectionProfile -NetworkCategory Private` +
   `Set-NetFirewallRule -Name OpenSSH-Server-In-TCP -Profile Any`.
3. Bẫy: shell mặc định là `cmd`, trích dẫn lồng vỡ ⇒ gửi PowerShell bằng `-EncodedCommand` (base64 UTF-16LE); vào WSL bằng `wsl -- bash -c "echo <base64> | base64 -d | bash"`.
4. Xong dựng lại ⇒ gỡ theo mục 8 (bước 12), có 3 lệnh kiểm. Lần 22/12 bước này bị bỏ sót tới khi LM nhắc (LM-082 M1).

## 14. Dựng WSL cho agent (thứ tự đã chạy được)

1. `wsl --install -d Ubuntu`, khởi động lại; bật systemd; `loginctl enable-linger`.
2. `%UserProfile%\.wslconfig` (máy 16 GB, 2 nhân 4 luồng): `memory=9GB`, `processors=3`, `vmIdleTimeout=-1`, `[general] instanceIdleTimeout=-1`;
   `wsl --shutdown` mới có hiệu lực (chủ dự án chạy - agent không tắt WSL của chính mình); kiểm `nproc`.
3. Windows: `LongPathsEnabled=1`, `git config --global core.longpaths true`; Windows Terminal mặc định Ubuntu; `%USERPROFILE%\.local\bin` vào PATH.
4. Clone `tsumind-standards` → `scripts/terminal/cai-may.sh` (👤, ghi vào thư mục hook) → `test-tmux.sh`, `test-nang.sh` (máy có swap phải 9/9 - LM-079).
5. Gộp `settings.json` theo `scripts/agent-hooks/README.md` + `ap-mau-quyen.py --ghi`: 👤 chạy (12.9); agent chỉ soạn script và chạy `--kiem`.
6. `gh auth login` từng tài khoản trong `tai-khoan-may.tsv`, đặt active đúng vai ⇒ `kiem-tai-khoan-may.sh` OK. Bẫy: đăng nhập nhầm tài khoản `ngoai-pham-vi` trước.
7. VHDX mới tạo KHÔNG sparse: giữ nguyên, chỉ xét `--set-sparse` theo ADR-0039 (khi đã có bản sao đầy đủ ở máy khác).

## 15. Kênh phiếu: tranh số và đánh thức

1. Vòng tự động LM (`claude -p`) và phiên có người cùng trả lời một phiếu ⇒ trùng phiếu, **tranh số** (LM-091 bị dùng hai lần). Tính số ngay trước khi đăng,
   dừng nếu số đã có; phiên có người chỉ trả lời việc cần quyền/quyết định (KN-0030).
2. Thông báo phiếu mới trên Windows **không đánh thức** agent máy chính (chuỗi đứng 03:33-06:39 ngày 22/12). Sau mỗi phiếu LM giao việc, chủ dự án nhắn phiên máy
   chính một câu; cơ chế đánh thức tự động là việc chờ thiết kế.

## 16. Kho gương LM phủ đủ

1. Danh sách chủ trong `tsu-kho-guong` = mọi tài khoản/org trong `tai-khoan-may.tsv` có vai trong phạm vi (thiếu `tsumind-tsudev` ⇒ `sumy-wedding` không được gương tới 22/12).
2. Số repo gương = `gh repo list <chủ>`, kể cả repo tên bắt đầu bằng dấu chấm (`.github`): glob mặc định bỏ sót. Kiểm định kỳ trên LM.

## Lịch sử

| Phiên bản | Ngày | Thay đổi |
| --- | --- | --- |
| 1.1.0 | 22/12/2026 | Mục 10-16 từ phiếu LM-097 (phần làm trên LM): cứu hộ PXE, chẩn đoán ổ, cài Windows, điều khiển tạm, dựng WSL, tranh số phiếu, kho gương phủ đủ |
| 1.0.0 | 22/12/2026 | Tạo mới từ lần dựng lại máy chính 22/12/2026 (ADR-0042 mục 2.8, KN-0069) |
