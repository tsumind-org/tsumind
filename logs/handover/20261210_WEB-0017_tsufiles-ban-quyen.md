# PHIẾU WEBSITE CHÍNH - TsuFiles: cập nhật (trang Bản quyền, số người đóng góp)

- **Mã phiếu**: WEB-0017
- **Từ**: `tsumind-org/tsufiles` (phiên `tsufiles-c6`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 10/12/2026
- **Trạng thái**: HOÀN THÀNH
- **Sự kiện**: đổi thông tin (phiếu `20261125-BQ1` mục 4 - dòng ngắn trên thẻ app)

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị     | TsuFiles                                                                                                              |
| Repo             | `tsumind-org/tsufiles` - repo gốc (hard fork): `KnifeLemon/Filee` (public)                                            |
| Website sản phẩm | `https://files.tsumind.com/ban-quyen/` - khối Tác giả, Đồng tác giả, Người đóng góp, Các phiên bản (tsufiles PR #253) |
| Dòng ngắn        | `Tác giả: TsuMIND + 85 người đóng góp`                                                                                |

## 2. Nền tảng và tải về

Không đổi (Windows 2.4.1-vn.1; Linux, macOS tạm dừng).

## 3. Việc cần làm trên `tsumind.com`

- [ ] `ecosystem.ts`: thêm `upstream: 'KnifeLemon/Filee'` cho mục tsufiles (cùng cách BQ1C đã làm cho tsutramon). Hiện
      `eco-contributors.js` chỉ đếm `tsumind-org/tsufiles` (58) - trang bản quyền đếm người KHÁC NHAU của cả hai repo = **85**.
- [ ] Đối chiếu bộ lọc: trang tsufiles loại `type != User`, `*[bot]`, `dependabot`, `github-actions`, **`claude`, `copilot`**
      (tài khoản công cụ trợ lý lập trình đồng ký tên commit, không phải người - có 30 commit ở Filee) và 3 tài khoản chủ dự án
      `tsumind-tsudev`, `tsudev-tsudev`, `nguyentrangtinhsu`. Nếu `AUTOMATION_LOGINS`/`OWNER_LOGINS` chưa có các tên này thì số sẽ lệch.
- [ ] Nguồn đối chiếu máy đọc được (sau khi #253 gộp): `https://raw.githubusercontent.com/tsumind-org/tsufiles/main/website/src/data/tac-gia.generated.json`
      trường `soNguoiDongGop` (khác chủ dự án, gồm cả tác giả gốc KnifeLemon); workflow `tac-gia.yml` (PR #254) chụp lại hằng tuần.

## 4. Ghi chú phát hành ngắn

Không có phát hành.

## 5. Bài học rút ra khi làm website sản phẩm

- Ảnh đại diện người đóng góp tải về lúc chụp (64px, kiểm magic bytes, chỉ host `avatars.githubusercontent.com`) và phục vụ cùng
  nguồn: giữ CSP `img-src 'self'` và ADR-0008 (người xem không gọi GitHub). 88 ảnh ~452 KB, `loading="lazy"` - LCP không đổi đáng kể.
- Repo tắt "Actions tạo PR" ⇒ workflow đẩy nhánh rồi kích `workflow_dispatch` các check bắt buộc trên nhánh (run gắn SHA đầu nhánh)
  để không phải đóng/mở lại PR bằng tài khoản người.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: 10/12/2026 - làm ngay thay vì chờ ECO-h. Bộ lọc `scripts/eco-contributors.js` đã có `claude`,
  `copilot`, `github-actions`, `*[bot]`, `type != User` và các tài khoản chủ dự án (`OWNER_LOGINS`) - khớp trang tsufiles.
- **Đã cập nhật**: `ecosystem.ts` thêm `upstream: 'KnifeLemon/Filee'`; `npm run eco:contributors` ⇒ tsufiles **85** (repo gốc thêm 27 người,
  gồm KnifeLemon) = đúng số `/ban-quyen/` của tsufiles. PR "fix(eco): đếm người đóng góp repo gốc của tsufiles + lotus-share".
- **Ngày**: 10/12/2026
