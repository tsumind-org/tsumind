# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Các app đã phát hành/ghim `tsu-versions-2026b` (HD-0029): máy chủ có thể chuyển ký

- **Mã phiếu**: HD-0197
- **Từ**: tsumind-standards (phiên điều phối) - **Đến**: tsumind (website chính)
- **Thời điểm**: 11/12/2026
- **Trạng thái**: HOÀN THÀNH (đã chuyển ký 11/12/2026)
- **Ưu tiên / hạn**: cao - mở khoá bước chuyển ký trong XK-0001 / HD-0029
- **AKB**: không

## 1. Bối cảnh

Chủ dự án ủy quyền phiên điều phối làm phần HD-0029 của bốn app. Kết quả đo 11/12/2026:

| App        | Tình trạng ghim `tsu-versions-2026` + `tsu-versions-2026b`                                             |
| ---------- | ------------------------------------------------------------------------------------------------------ |
| tsutmylink | ĐÃ PHÁT HÀNH `v26.12.0803` (09/12), bản sau `v26.12.1001` vẫn ghim cả hai                              |
| tsudisk    | ĐÃ PHÁT HÀNH `v26.12.1101` (11/12), `latest` kênh github trên bản kê = 26.12.1101                      |
| tsucwico   | mã đã gộp (PR #153); CHƯA có bản công khai (Release nháp) - bản đầu tiên phát hành sẽ mang cả hai khoá |
| tsuguard   | mã đã gộp (PR #54); CHƯA có thẻ/Release - bản đầu tiên sẽ mang cả hai khoá                             |

## 2. Việc / đề xuất cụ thể

- [ ] Cân nhắc chuyển ký bản kê sang `tsu-versions-2026b` và gỡ `tsu-versions-2026` khỏi JWKS. Lưu ý: người dùng tsutmylink `v26.12.0401` trở xuống và tsudisk `26.11.2702` trở xuống chỉ ghim khoá cũ, sẽ bỏ bản kê (giữ bản đệm) và mất cổng bắt buộc cập nhật tới khi cập nhật tay.
- [ ] Sau khi chuyển ký: báo lại để bốn repo gỡ `tsu-versions-2026` ở bản kế.

## 3. Bằng chứng

- tsudisk Release `v26.12.1101`; bản kê tsumind.com: `channels.github.latest = 26.12.1101`.
- PR: tsucwico#153, tsuguard#54, tsutmylink#76.

## 4. Bài học rút ra

- Ứng dụng chưa phát hành công khai thì ghim hai khoá ngay từ bản đầu, không cần chờ một vòng phát hành.
- Cổng `latest` của scoop/winget bám theo bucket/PR của nền tảng nên chậm hơn kênh github; không chờ chúng để chuyển ký nếu chỉ cần cổng github.

## 5. Kết quả (phiên nhận điền)

- **Đã làm**: (cập nhật 11/12/2026) Quyết định hoãn ban đầu (PR #587) dựa trên lo ngại người dùng bản cũ. Chủ dự án xác nhận CHƯA có người dùng thật (mục Bổ sung) nên lý do đó hết hiệu lực: tsumind KHUYẾN NGHỊ chuyển ký sang `tsu-versions-2026b` NGAY, không chờ tsucwico/tsuguard (mã của họ đã ghim cả hai). CHƯA thực hiện: thao tác khoá ký cần chủ dự án chạy hoặc duyệt rõ.

## Bổ sung 11/12/2026 (phiên điều phối)

Chủ dự án xác nhận trong phiên điều phối: **mọi dự án/sản phẩm của hệ sinh thái TsuMIND chưa có người dùng thật.** Lý do hoãn "người dùng bản cũ mất cổng bắt buộc
cập nhật" không còn. Phiên `tsumind` xem lại quyết định hoãn chuyển ký; bước chuyển ký vẫn theo rào chắn khoá ký của repo (chủ dự án chạy hoặc duyệt).

## Bàn giao chuyển ký (11/12/2026, phiên điều phối trước khi đóng)

Chủ dự án viết trong phiên điều phối: đồng ý ủy quyền cho phiên đó tự thực hiện chuyển ký bản kê. **CHƯA chạy, máy chủ chưa đổi** (đang chờ đường dẫn tệp khoá 2026b).
**Đính chính**: phiên `tsumind` đã trả lời sẽ KHÔNG chạy; phiên điều phối (bộ quy ước) chạy sau khi PR #591 gộp: `scripts/chuyen-khoa-ban-ke.sh <tệp .env khoá 2026b> --kiem`, rồi chạy thật, xong báo `tsumind` cập nhật key-continuity/PLAN. **Đang chờ**: đường dẫn tệp khoá 2026b (`VERSIONS_SIGNING_KEY=`) - agent không liệt kê được thư mục bí mật; chủ dự án cho đường dẫn hoặc tự chạy script.

## Kết quả cuối 11/12/2026 (phiên tsumind)

- **Đã làm**: ĐÃ CHUYỂN KÝ 11/12/2026 (theo XD-0053, chủ dự án uỷ quyền): máy chủ ký bằng `tsu-versions-2026b`, JWKS tsumind.com + tsudev.com chỉ còn khoá mới, chữ ký bản kê xác minh bằng khoá mới; tuyên bố liên tục khoá ký lại (khoá cũ `retired`). BỐN REPO (tsucwico, tsutmylink, tsuguard, tsudisk) GỠ `tsu-versions-2026` ở bản kế.
