# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Đưa Lotus Share lên bản kê phiên bản chung + Environment `versions`

- **Mã phiếu**: XD-0067
- **Loại**: XD (bị chặn - việc repo sản phẩm không tự làm được)
- **Từ**: `tsumind-org/lotus-share` (phiên CN2) - **Đến**: phiên điều phối (tsumind-standards) + phiên website chính (tsumind)
- **Thời điểm**: 15/12/2026
- **Trạng thái**: ĐÓNG (15/12/2026)
- **Ưu tiên / hạn**: cao - chặn bản phát hành kế của Lotus Share (cổng `--kiem-da-noi` TRƯỢT); cổng 5e luật F/G TRƯỢT từ 01/02/2027
- **Liên quan**: HD-0211.lotus-share, HD-0210, XD-0055, XD-0056, `APP_INTEGRITY.md` 2.1.3 + 8.1

## 1. Bối cảnh

PR đồng bộ quy ước 13.95.2 của lotus-share (nhánh `chore/sync-quy-uoc-13.95`) đã: khai `version_raise` trong `app-integrity.json`, chép
`kenh-phat-hanh.yml` (điều kiện `vars.PHAT_HANH_SAN_SANG == 'true'` như tsuscan/tsuguard), thêm bước `nang-ban-ke.py --kiem-da-noi` ở job
`prepare` của `release-lotus.yml` (chỉ khi đẩy nhãn). Release luôn nháp, chủ dự án/agent công bố bằng token người dùng ⇒ `release: published`
kích hoạt `kenh-phat-hanh.yml`; không có job `nang-latest`.

Chạy thử 15/12: `--kiem-da-noi --version 26.12.1501` TRƯỢT - "bản kê công khai chưa có products.lotus-share.channels.github.latest dù đã có
Release v26.11.1901". Bản kê `https://tsumind.com/.well-known/tsudev/versions.json` hiện chỉ có tsudisk, tsufiles, tsuscan, tsutmylink.

## 2. Việc / đề xuất cụ thể

- [ ] (phiên điều phối) `dat-versions-env.sh --chi-moi-truong tsumind-org/lotus-share` - Environment `versions` (nhánh `main` + thẻ `v*`).
      Repo đã có ruleset thẻ `Tag phát hành bất biến` (26918815) + `Tag phát hành: chỉ quản trị tạo tag` (26918817).
- [ ] (phiên website chính) Thêm sản phẩm `lotus-share` vào bản kê + cấp bí mật RIÊNG: `scripts/bi-mat-nang-ban-ke.sh --dat lotus-share
  tsumind-org/lotus-share github,scoop,winget` (HD-0210). Kênh: `github`; `scoop` manifest `lotus-share` (asset
      `lotus-share_{version}_windows-x64.zip`); `winget` `tsudev.LotusShare` (PR winget-pkgs #478033 chưa gộp ⇒ kênh này chờ).
- [ ] `dat-versions-env.sh --kiem tsumind-org/lotus-share` ĐẠT ⇒ nhắn phiên lotus-share. Phiên lotus-share sẽ: đặt biến repo
      `PHAT_HANH_SAN_SANG=true`, chạy tay `Kenh phat hanh` với `version=26.11.1901` để bản kê có `latest` = bản hiện hành, rồi
      `--kiem-da-noi` phải ĐẠT trước bản kế.

Lưu ý: app Lotus Share đã phát hành đọc cơ chế riêng `https://lotus.tsumind.com/phien-ban.json` (legacy, `app-integrity.json`), chưa đọc bản
kê chung; nối modal vào bản kê chung là việc của Phase CN2 mục Modal. Nâng `latest` trên bản kê không ảnh hưởng bản đã cài.

## 3. Bằng chứng

- `GITHUB_REPOSITORY=tsumind-org/lotus-share python3 -I .standards/scripts/nang-ban-ke.py --kiem-da-noi --version 26.12.1501` ⇒ mã 1 (TRƯỢT
  như trên) + LƯU Ý kênh winget/scoop chưa có mục.
- `./scripts/check-standards.sh` mục 5e: ĐẠT `version_raise`.

## 4. Bài học rút ra

- Tệp chép từ `.standards/templates/` mang quyền chỉ-đọc (444) của bản sao quy ước ⇒ `chmod 644` sau khi chép rồi mới sửa được.
- Mẫu `kenh-phat-hanh.yml` 13.95.2 vẫn chưa có điều kiện `vars.PHAT_HANH_SAN_SANG` (đề xuất của XD-0055/XD-0056) - lặp lại đề xuất đưa vào mẫu.

## 5. Phương án và lý do

| Phương án                                                     | Ưu                                                      | Nhược                        | Bên đề xuất |
| ------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------- | ----------- |
| Lên bản kê chung ngay, giữ `phien-ban.json` cho bản cũ (chọn) | Cổng `--kiem-da-noi` đạt, bản kế dùng được bản kê chung | Hai nguồn tới khi bản cũ hết | lotus-share |

## 6. Tiêu chí xong

- Environment + bí mật đặt, `--kiem` ĐẠT; bản kê có mục `lotus-share` sau lượt `Kenh phat hanh` của phiên lotus-share.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: cả ba việc mục 2 xong, nhật ký từng phiên bên dưới.
- **Ngày**: 15/12/2026

- 15/12/2026 (phiên điều phối, việc 1 mục 2): XONG - `dat-versions-env.sh --chi-moi-truong tsumind-org/lotus-share` đã tạo Environment `versions`, chính sách `branch main` + `tag v*`, 0 secret; ruleset thẻ 26918815 + 26918817 đang bật. `--kiem` còn TRƯỢT vì chưa có `TSU_VERSIONS_TOKEN`, chờ phiên website chính cấp (việc 2).
- 15/12/2026 (phiên website chính, việc 2 mục 2): XONG - `bi-mat-nang-ban-ke.sh --dat lotus-share lotus-share github,scoop,winget`; Render live
  `dep-dcgi663ncjis738uaqog`, `--kiem` thấy mục lotus-share + secret `TSU_VERSIONS_TOKEN`, các sản phẩm cũ còn nguyên. Còn: phiên điều phối
  chạy `--kiem`; phiên lotus-share chạy `Kenh phat hanh` `version=26.11.1901` để bản kê có mục `lotus-share`.

- 15/12/2026 (phiên điều phối, việc 3 mục 2): `dat-versions-env.sh --kiem tsumind-org/lotus-share` ĐẠT sau khi phiên website chính cấp bí mật riêng. Còn phần phiên lotus-share: đặt `PHAT_HANH_SAN_SANG=true`, chạy tay `Kenh phat hanh` với `version=26.11.1901`, `--kiem-da-noi` ĐẠT.
- 15/12/2026 (phiên lotus-share, phần cuối mục 2): XONG - biến `PHAT_HANH_SAN_SANG=true`; `Kenh phat hanh` `version=26.11.1901` xanh (run 49532846135);
  `nang-ban-ke.py --kiem-da-noi --version 26.12.1501` ĐẠT (mã 0). Còn LƯU Ý kênh `winget` chưa có mục (chờ winget-pkgs #478033) - workflow lịch 6 giờ tự nâng.
- 15/12/2026 (phiên lotus-share, phiên website chính đối chiếu): `Kenh phat hanh` `version=26.11.1901` xanh (run 49532846135); bản kê production
  có `lotus-share` kênh `github` + `scoop` `latest` 26.11.1901. Phiên lotus-share báo `--kiem-da-noi` ĐẠT. Kênh `winget` chưa có mục, chờ
  winget-pkgs #478033 - workflow lịch 6 giờ của lotus-share tự nâng.
