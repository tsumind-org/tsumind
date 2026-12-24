# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Thiết lập Environment `versions` cho tsuguard

- **Mã phiếu**: XD-0055
- **Từ**: tsumind-org/tsuguard (phiên `tsuguard-pb`) - **Đến**: phiên điều phối (tsumind-standards / tsumind)
- **Thời điểm**: 11/12/2026
- **Trạng thái**: ĐÓNG
- **Ưu tiên / hạn**: vừa - trước bản phát hành đầu (cổng 5e TRƯỢT từ 01/01/2027 nếu thiếu `version_raise`; repo đã khai)
- **AKB**: không

## 1. Bối cảnh

PB6 (HD-0084): tsuguard đã khai `version_raise` trong `app-integrity.json` + chép `.github/workflows/kenh-phat-hanh.yml` (cổng 5e ĐẠT).
Workflow chỉ chạy khi biến repo `PHAT_HANH_SAN_SANG=true` (ADR-0010: chưa phát hành tới khi XK3 đóng). Chưa có `release.yml` ⇒ job
`nang-latest` làm ở P7.

## 2. Việc / đề xuất cụ thể

- [x] Khi sẵn sàng phát hành: `dat-versions-env.sh tsumind-org/tsuguard` (Environment `versions` + secret `TSU_VERSIONS_TOKEN`), rồi `--kiem` ĐẠT
- [x] Đặt biến repo `PHAT_HANH_SAN_SANG=true` (hoặc báo tsuguard làm)

## 3. Bằng chứng

`./scripts/check-standards.sh` mục 5e: ĐẠT `version_raise`. `nang-ban-ke.py --dry-run`: 404 vì chưa có Release (đúng dự kiến).

## 4. Bài học rút ra

- Mẫu `kenh-phat-hanh.yml` có cron 6 giờ: repo chưa phát hành nên thêm điều kiện biến repo, tránh lượt đỏ định kỳ. Bộ quy ước có thể đưa điều kiện này vào mẫu.

## 5. Phương án và lý do (bắt buộc với phiếu XD)

| Phương án                                    | Ưu                            | Nhược                      | Bên đề xuất |
| -------------------------------------------- | ----------------------------- | -------------------------- | ----------- |
| Điều kiện biến `PHAT_HANH_SAN_SANG` (đã làm) | Không lượt đỏ trước phát hành | Sửa nhẹ mẫu                | tsuguard    |
| `version_raise: {"na": ...}`                 | Không cần workflow            | Phải đổi lại khi phát hành | -           |

## 6. Tiêu chí xong

- Environment + secret đặt xong, `--kiem` ĐẠT.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: Environment `versions` (main + `v*`) giữ secret `TSU_VERSIONS_TOKEN` riêng của tsuguard; máy chủ nhận mục `tsuguard` [github, winget, scoop], deploy live; `dat-versions-env.sh --kiem` ĐẠT; đặt `PHAT_HANH_SAN_SANG=true`.
- **Ngày**: 24/12/2026
- **Ghi chú cho phiên gửi**: công bố được bản nháp 26.12.2401; kiểm lượt `kenh-phat-hanh.yml` đầu tiên không trả 401.
