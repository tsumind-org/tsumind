# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - TsuDisk bỏ tài khoản: ngừng client OIDC `tsudisk`, thông báo + xoá dữ liệu tài khoản trên máy chủ

> **Mã mới (ADR-0017, LO-0019)**: XD-0017 - thay mã trùng `XD-0005`; gọi phiếu này bằng XD-0017.

- **Mã phiếu**: XD-0017
- **Từ**: tsumind-org/tsudisk (phiên `agent-tsudisk`, phiên 29) - **Đến**: tsumind-org/tsumind (website chính + máy chủ tài khoản)
- **Thời điểm**: 02:57 05/12/2026
- **Trạng thái**: MỞ
- **Ưu tiên / hạn**: vừa - trước khi TsuDisk phát hành bản kế tiếp (bản gỡ tài khoản)
- **AKB**: `tsudisk#LES-20261204-2154-1bca` (cổng egress tĩnh không thấy đường OIDC cùng máy chủ với bản kê)

## 1. Bối cảnh

Theo ADR-0008 bộ quy ước (dữ liệu tuyệt đối ở thiết bị), TsuDisk đã gỡ toàn bộ đăng nhập trong ADR-0014 của repo tsudisk (nhánh
`refactor/nb1-bo-tai-khoan`, chưa phát hành). Bản 26.11.2202 → 26.11.2702 đã phát hành có client OIDC native `tsudisk` trên
`tsumind.com/oidc` (đăng ký 22/11/2026, phiếu `20261122-DK1`), gọi `/oidc/auth`, `/oidc/token`, `/oidc/token/revocation`, `/oidc/jwks`,
`/api/me/entitlements` kèm DPoP + `X-Tsu-Installation`. Bản mới chỉ còn GET `/.well-known/tsudev/versions.json(.sig)` (E1).

Bản mới tự xoá refresh token + khoá DPoP + mã cài đặt trên máy người dùng ở lần chạy đầu, KHÔNG gọi thu hồi lên máy chủ (thêm lượt mạng
ngoài E1). Phía máy chủ vì vậy còn phiên/refresh token và bản ghi thiết bị của client `tsudisk` - phần này repo tsudisk không tự làm được.

## 2. Việc / đề xuất cụ thể

- [ ] Thông báo trước (website `tsumind.com/privacy` + trang tài khoản) rằng TsuDisk không còn dùng tài khoản; cho người dùng xuất dữ liệu
      trong hạn thông báo (ADR-0008 mục 3, Luật 91/2025/QH15 - đối chiếu văn bản gốc).
- [ ] Hết hạn thông báo: thu hồi mọi refresh token + phiên của client `tsudisk`, xoá bản ghi thiết bị/mã cài đặt (`X-Tsu-Installation`)
      gắn với client đó, ghi nhật ký xoá. Tài khoản dùng chung với sản phẩm khác: chỉ xoá phần của `tsudisk` (hoặc theo kế hoạch xoá tài
      khoản toàn hệ nếu đã có).
- [ ] Gỡ đăng ký client OIDC `tsudisk` (hoặc khoá, không nhận cấp mới) - SAU khi bản mới phát hành; bản cũ đang cài sẽ nhận lỗi đăng nhập,
      chấp nhận vì cổng phiên bản khoá bản cũ khi bản mới có trong bản kê.
- [ ] Người đã mua Pro qua web theo tài khoản có `aud=tsudisk`: báo chủ dự án để cấp `.tsulic` giữ nguyên `pro_until` (👤).
- [ ] GIỮ: bản kê `/.well-known/tsudev/versions.json` + `.sig` + `versions-jwks.json` (TsuDisk vẫn gọi, đường E1); thêm trường
      `revoked_lic` (mảng `lic_id`) khi cần thu hồi mã - TsuDisk đã đọc trường này (bỏ mục sai khuôn).

## 3. Bằng chứng

- tsudisk `docs/adr/0014-bo-tai-khoan-du-lieu-o-thiet-bi.md` mục 1.1 (bảng 7 đường mạng), mục 2.2, 2.6.
- tsudisk `src/TsuDisk.Core/Integrity/VersionSource.cs` (`HttpVersionSource`: chỉ `User-Agent: TsuMIND/tsudisk` + `X-Tsu-App`).
- tsudisk `network-egress.json`; `check-network-egress.sh` ĐẠT.

## 4. Bài học rút ra

- Gỡ tài khoản là việc hai phía: app xoá bí mật trên máy là đủ an toàn cho người dùng, nhưng dữ liệu cá nhân trên máy chủ chỉ hết khi máy chủ
  xoá - phải có phiếu riêng, không coi "app đã gỡ" là xong.
- Không gọi thu hồi token từ bản gỡ: giữ đúng E1, để máy chủ thu hồi hàng loạt theo client.

## 5. Phương án và lý do

| Phương án                                                     | Ưu                                     | Nhược                                                       | Bên đề xuất           |
| ------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------- | --------------------- |
| App gọi `/oidc/token/revocation` một lần khi dọn              | Thu hồi ngay                           | Thêm đường mạng ngoài E1 gửi bí mật; máy không mạng vẫn sót | -                     |
| **Máy chủ thu hồi + xoá theo client `tsudisk` sau thông báo** | Đúng ADR-0008, một chỗ, có nhật ký xoá | Cần phiên repo tsumind làm                                  | tsudisk (khuyến nghị) |

## 6. Tiêu chí xong

- Thông báo đã đăng; hết hạn ⇒ 0 refresh token/phiên/thiết bị của client `tsudisk` còn hiệu lực; nhật ký xoá có.
- Client OIDC `tsudisk` không còn cấp mã mới.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**:
- **Ngày**:
- **Ghi chú cho phiên gửi**:

> 24/12/2026 (đối chiếu BG-0029) - vẫn MỞ: máy chủ OIDC vẫn nhận client `tsudisk`; chưa có thông báo ở `/privacy`.

> 25/12/2026 - TsuDisk 26.12.1101 trở đi không còn gọi đăng nhập (đo mã nguồn hai thẻ); Scoop đã ở 26.12.1701. Đã viết thông báo và phần
> xoá tự động, ngày ngừng 25/01/2027 (`docs/PLAN.md` Phase TD-NGUNG). Mục Pro không còn áp dụng: Pro đã gỡ (ADR-0030). Vẫn MỞ tới khi xoá xong.
