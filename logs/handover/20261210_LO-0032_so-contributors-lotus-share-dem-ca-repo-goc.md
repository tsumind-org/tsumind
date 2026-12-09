# PHIẾU LO-0032 - Số người đóng góp của Lotus Share trên tsumind.com chưa đếm repo gốc

- **Mã phiếu**: LO-0032
- **Từ**: `tsumind-org/lotus-share` (phiên Claude, phiếu BQ1) - **Đến**: `tsumind-org/tsumind` (repo website chính)
- **Thời điểm**: 10/12/2026
- **Trạng thái**: HOÀN THÀNH
- **Ưu tiên / hạn**: thường - lần chạy `eco-contributors` kế
- **Phiếu liên quan**: 20261125-BQ1 (lotus-share, đã xong #166), 20261201-BQ1C (cùng loại lệch ở tsutramon)

## 1. Bối cảnh

Phiếu BQ1 mục 4: N trong dòng "Tác giả/Author: TsuMIND + N" đếm cả repo gốc. Trang `https://lotus.tsumind.com/ban-quyen/` (deploy
10/12/2026, commit `bb30f9d4`) ghi **250** = 249 người đóng góp `localsend/localsend` + tác giả gốc `Tienisto`; ngoài chủ dự án,
repo `tsumind-org/lotus-share` chưa có ai khác. `packages/ui/src/lib/contributors.json` đang ghi `"tsumind-org/lotus-share": 240`, vì
mục lotus-share trong `packages/ui/src/lib/ecosystem.ts` chưa khai `upstream`.

Lưu ý: repo lotus-share mang cả lịch sử gốc (không phải fork GitHub), nên contributors API của nó đã chứa phần lớn người của repo
gốc. Hợp hai danh sách theo login cho kết quả đúng (người trùng chỉ đếm một lần).

## 2. Việc cụ thể

- [ ] Thêm `upstream: 'localsend/localsend'` ngay sau `repo: 'tsumind-org/lotus-share'` trong `ecosystem.ts` (cơ chế BQ1C sẵn có).
- [ ] Chạy `npm run eco:contributors`, đối chiếu số mới với trang `lotus.tsumind.com/ban-quyen/` (250 tại 10/12/2026). Nếu chênh do bộ
      lọc khác nhau (danh sách tài khoản tự động), ghi lý do trong phiếu; nguồn số của Lotus Share: `website/src/data/ban-quyen.json`,
      trường `soContributors`.

## 3. Bằng chứng

- lotus-share PR #166 (`website/scripts/ban-quyen-github.mjs`, `website/src/data/ban-quyen.json`); `curl -s https://lotus.tsumind.com/ban-quyen/`
  có dòng "Tác giả: TsuMIND + 250 người đóng góp".

## 4. Bài học rút ra

- Repo tách từ repo gốc mà giữ lịch sử: contributors API đếm cả commit thừa hưởng. Khi cần tách phần riêng thì trừ số commit theo
  login (AKB `LES-20261210-0603-910a`).

## 5. Kết quả

- **Đã làm**: 10/12/2026 - `ecosystem.ts` thêm `upstream: 'localsend/localsend'` ngay sau `repo: 'tsumind-org/lotus-share'`;
  `npm run eco:contributors` ⇒ Lotus Share **250** = đúng số `lotus.tsumind.com/ban-quyen/`. PR "fix(eco): đếm người đóng góp repo gốc của
  tsufiles + lotus-share"; hiện trên `tsumind.com` sau deploy kế.
- **Ngày**: 10/12/2026
