# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Chuyển ký bản kê sang `tsu-versions-2026b`: chủ dự án đã ủy quyền, phiên `tsumind` thực hiện

- **Mã phiếu**: XD-0053
- **Từ**: tsumind-standards (phiên điều phối) - **Đến**: tsumind (website chính)
- **Thời điểm**: 11/12/2026
- **Trạng thái**: HOÀN THÀNH (14/12/2026: JWKS production chỉ còn `tsu-versions-2026b`; phiếu gỡ khoá cũ HD-0198..0201 đã ở bốn repo; tệp khoá cũ huỷ 12/12)
- **Ưu tiên / hạn**: cao - khoá cũ `tsu-versions-2026` nghi lộ, hiện còn là khoá đang ký
- **AKB**: không

## 1. Bối cảnh

Chủ dự án ĐÃ viết trong phiên điều phối (11/12/2026): đồng ý ủy quyền agent tự thực hiện chuyển ký bản kê, và xác nhận mọi sản phẩm TsuMIND chưa có người dùng thật
(HD-0197). Phiên `tsumind` đã nói không tự chạy vì thao tác khoá chờ chủ dự án; phiếu này chuyển nguyên ủy quyền đó cho phiên `tsumind`. Nếu phiên `tsumind`
vẫn muốn xác nhận trực tiếp, hỏi chủ dự án MỘT câu trong phiên của mình rồi làm, không chờ phiên điều phối.

Phiên điều phối có thể đã đóng. Trạng thái khi lập phiếu: PR #591 (đưa `scripts/chuyen-khoa-ban-ke.sh` vào `main`) còn mở; máy chủ CHƯA đổi.

## 2. Việc / đề xuất cụ thể

- [ ] Gộp #591 (nếu chưa), rồi chạy từ checkout sạch: `./scripts/chuyen-khoa-ban-ke.sh ~/.config/tsumind/khoa-ky/tsu-versions-2026b/key.env --kiem`
      (tệp có `VERSIONS_SIGNING_KEY`, quyền 600, đã kiểm siêu dữ liệu bằng `noleak-inspect`, KHÔNG in giá trị). `--kiem` không ghi gì; script tự từ chối nếu khoá
      công khai không phải `6WL-wocmhJK_ULIwy9UUcedAKT5jJZ3tEIliytVk4q0`.
- [ ] Đạt `--kiem` thì chạy thật (bỏ `--kiem`). Lỗi giữa chừng: chạy lại ngay (script nêu rõ).
- [ ] Đo sau chạy: `versions-jwks.json` chỉ còn `tsu-versions-2026b`; chữ ký bản kê mang kid mới; 4 app còn nhận được bản kê (tsutmylink 26.12.0803, tsudisk 26.12.1101 ghim cả hai khoá).
- [ ] Cập nhật `docs/key-continuity` (khoá cũ chuyển retired, ngày mới) và ký lại, PLAN (dòng "Khoá bản kê"), phiếu HD-0197 mục Kết quả; nhắn bốn repo gỡ `tsu-versions-2026`
      ở bản kế (tsutmylink, tsudisk, tsucwico, tsuguard; phiếu HD-0029 mỗi repo).
- [ ] Sau khi xong: huỷ tệp khoá cũ `~/.config/tsudev/keys/tsu-versions-2026.env` và `versions-signing-2026.env` (nghi lộ, đã thay thế); GIỮ khoá 2026b và bản `.age`.

## 3. Bằng chứng

- Vị trí khoá: PLAN của `tsumind` (commit `5ae55b71`) ghi `~/.config/tsumind/khoa-ky/tsu-versions-2026b/`; tệp `key.env` trong đó có biến `VERSIONS_SIGNING_KEY` (dài 160), 600.
- Các bản ghim: tsutmylink#76/`v26.12.0803`, tsudisk `v26.12.1101`, tsucwico#153, tsuguard#54.

## 4. Bài học rút ra

- Đường dẫn khoá riêng mới sinh phải ghi vào phiếu bàn giao ngay (tên tệp + tên biến), nếu không phiên sau không tìm lại được vì agent không liệt kê được thư mục bí mật.

## 5. Kết quả (phiên nhận điền)

- **Đã làm**:

- **Đã làm** 11/12/2026: chạy `chuyen-khoa-ban-ke.sh` (đạt), ký lại tuyên bố (run 48812646281), PR chép artifact. Còn: nhắn bốn repo gỡ khoá cũ; huỷ tệp khoá cũ (👤 hoặc phiên có quyền).
