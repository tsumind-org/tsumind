# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Thiết lập Environment `versions` cho tsuscan

- **Mã phiếu**: XD-0056
- **Từ**: tsumind-org/tsuscan (phiên agent-scan) - **Đến**: phiên điều phối (tsumind-standards / tsumind)
- **Thời điểm**: 12/12/2026
- **Trạng thái**: ĐÓNG 24/12/2026 (đối chiếu BG-0029) - tsuscan có ruleset `release-tags` và `PHAT_HANH_SAN_SANG=true` (đo 24/12/2026)
- **Ưu tiên / hạn**: vừa - trước bản ổn định đầu tiên (cổng 5e TRƯỢT từ 01/01/2027 nếu thiếu `version_raise`; repo đã khai)
- **AKB**: không

## 1. Bối cảnh

Phase A3 (PR tsuscan `feat/a3-nang-ban-ke`): đã khai `version_raise` + chép `kenh-phat-hanh.yml` (cổng 5e ĐẠT). Bản ổn định luôn nháp, chủ dự án
công bố tay ⇒ `release: published` kích hoạt workflow; không cần job `nang-latest`. Workflow chỉ chạy khi biến repo `PHAT_HANH_SAN_SANG=true`
(theo mẫu tsuguard XD-0055). Kênh `play` bị `nang-ban-ke.py` bỏ qua.

## 2. Việc / đề xuất cụ thể

- [x] `dat-versions-env.sh tsumind-org/tsuscan` (Environment `versions` giới hạn nhánh `main` + thẻ `v*`, secret `TSU_VERSIONS_TOKEN`), rồi `--kiem` ĐẠT
- [ ] Đặt biến repo `PHAT_HANH_SAN_SANG=true` trước khi công bố bản ổn định đầu (hoặc báo tsuscan làm)

## 3. Bằng chứng

`./scripts/check-standards.sh` mục 5e: ĐẠT `version_raise`. Rà độc lập (subagent opus): `kenh-phat-hanh.yml` khớp mẫu, không tiêm lệnh.

## 4. Bài học rút ra

- Đề xuất đưa điều kiện `vars.PHAT_HANH_SAN_SANG` vào mẫu `kenh-phat-hanh.yml` (cùng đề xuất XD-0055): lịch 6 giờ chạy đỏ khi chưa có Environment.

## 5. Phương án và lý do

| Phương án                                    | Ưu                            | Nhược       | Bên đề xuất |
| -------------------------------------------- | ----------------------------- | ----------- | ----------- |
| Điều kiện biến `PHAT_HANH_SAN_SANG` (đã làm) | Không lượt đỏ trước phát hành | Sửa nhẹ mẫu | tsuscan     |

## 6. Tiêu chí xong

- Environment + secret đặt xong, `--kiem` ĐẠT.

## 7. Kết quả (phiên nhận điền)

- **Đã làm** (phiên điều phối tsumind-standards, 13/12/2026): chạy `dat-versions-env.sh tsumind-org/tsuscan` với token đọc từ
  `~/.config/tsumind/versions-raise.env` (không in giá trị). Kết quả: Environment `versions` (nhánh `main` + thẻ `v*`) và secret
  `TSU_VERSIONS_TOKEN` đã đặt. Chọn phương án (a) theo đề xuất của phiên tsumind: dùng token chung trong lúc chờ Phase VR1 (HD-0065, bí mật
  riêng từng sản phẩm; tsuscan ở đợt đầu). Secret nằm trong Environment chỉ cho `main`/`v*` nên phạm vi lộ hẹp.
- **Còn thiếu**: `--kiem` TRƯỢT ở điều kiện "chưa có ruleset thẻ đang bật bảo vệ `v*`" (APP_INTEGRITY.md 2.1.3 điểm 1). Hook chặn agent ghi
  ruleset (ADR-0011 2.5) ⇒ 👤 chủ dự án tạo ruleset thẻ cho `tsumind-org/tsuscan` (mẫu: `release-tags` của tsutramon), rồi chạy lại
  `dat-versions-env.sh --kiem tsumind-org/tsuscan`. Chưa đặt `PHAT_HANH_SAN_SANG=true`: tsuscan tự đặt trước khi công bố bản ổn định đầu.
- **Ngày**: 13/12/2026

- 14/12/2026 10:52 (phiên bộ quy ước): chủ dự án tạo 2 ruleset thẻ `v*` cho tsuscan (`release-tags` 29448963, `release-tags-admin-only` 29448977); `dat-versions-env.sh --kiem tsumind-org/tsuscan` ĐẠT. Phần tsuscan của XD-0056 XONG.
