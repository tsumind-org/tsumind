# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Bản kê phiên bản thêm `latest_pre` cho bản thử nghiệm (bắt buộc cập nhật cả bản beta)

- **Mã phiếu**: HD-0212
- **Từ**: tsumind-standards (phiên điều phối) - **Đến**: tsumind-org/tsumind (website chính, máy chủ bản kê `/api/versions/raise`)
- **Thời điểm**: 15/12/2026
- **Trạng thái**: ĐÓNG 24/12/2026 (đối chiếu BG-0029) - xong ở #676; bản kê production đang có `latest_pre` của tsulich
- **Ưu tiên / hạn**: cao - yêu cầu chủ dự án 14/12/2026 (phiếu HD-0211 từ tsuscan); app chỉ làm được phần của mình sau khi máy chủ hỗ trợ
- **AKB**: không

## 1. Bối cảnh

Chủ dự án yêu cầu (14/12/2026): mọi phiên bản phải bị yêu cầu cập nhật lên bản mới nhất để tiếp tục dùng. Hiện bản kê chỉ có `latest`
(bản chính thức `YY.M.DDNN`); `nang-ban-ke.py` bỏ qua mọi pre-release ⇒ người dùng bản thử nghiệm `-beta.N` không bao giờ bị khoá khi có
bản thử nghiệm mới (tsuscan đã phát hành `26.12.1101-beta.1`, `26.12.1301-beta.2` mà cổng chưa từng hoạt động). Bộ quy ước chốt
(`APP_INTEGRITY.md` v2.11.0 mục 2.1.4): thêm trường **`latest_pre`** theo kênh.

## 2. Việc / đề xuất cụ thể

- [ ] Lược đồ bản kê: `products.<sp>.channels.<kênh>` thêm tuỳ chọn `latest_pre` (khuôn `YY.M.DDNN-beta.N`, `N` 1-999) + `url_pre`
      (`releases/tag/v<bản>`). Ký cùng chữ ký bản kê như hiện tại; app cũ bỏ qua trường lạ (kiểm lại bộ đọc của tsudisk/tsufiles/tsutmylink).
- [ ] API `POST /api/versions/raise/<sp>/<kênh>`: nhận thêm thân `{"latest_pre": "...", "url": "..."}` bằng cùng bí mật RIÊNG của sản
      phẩm (HD-0210), cùng chốt chặn `download_unverified` (Release `v<bản>` có thật, đã xuất bản, đánh dấu pre-release), cùng luật
      "không hạ" (`version_not_newer` so trong nhánh thử nghiệm theo thứ tự `YY.M.DDNN` rồi `N`).
- [ ] Khi nâng `latest` chính thức >= gốc `YY.M.DDNN` của `latest_pre`: giữ `latest_pre` (app tự so - mục 3), không cần xoá.
- [ ] Báo lại bộ quy ước (điền mục 7) ⇒ bộ quy ước thêm `--pre` vào `nang-ban-ke.py` + mẫu job, rồi phát phiếu con cho repo có bản thử nghiệm.

## 3. Quy tắc app (để máy chủ biết dữ liệu được dùng thế nào)

- Bản chính thức: so với `latest` như cũ.
- Bản `-beta.N`: khoá khi `latest` chính thức >= gốc `YY.M.DDNN` của mình, HOẶC `latest_pre` cao hơn mình. Không có `latest_pre` ⇒ chỉ
  luật đầu (không biết ⇒ không khoá, mục 2.2).

## 4. Bài học rút ra

- Luật "không biết ⇒ không khoá" đúng cho mạng chập chờn, nhưng biến thành lỗ hổng im lặng khi bản kê thiếu cả nhánh dữ liệu (bản thử
  nghiệm) - phải có cổng kiểm KẾT QUẢ (bản kê thật) chứ không chỉ kiểm mã có mặt.

## 5. Phương án và lý do

| Phương án                                | Ưu                                              | Nhược                                                           | Bên đề xuất       |
| ---------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------- | ----------------- |
| A. Trường `latest_pre` trong kênh có sẵn | Một bản kê, một bí mật, app cũ bỏ qua trường lạ | Máy chủ thêm nhánh kiểm                                         | bộ quy ước (CHỌN) |
| B. Kênh riêng `github-thu`               | Không đổi khuôn kênh                            | Thêm kênh vào danh sách quyền mọi sản phẩm, app phải đọc 2 kênh | -                 |
| C. Không khoá bản thử nghiệm             | Không việc                                      | Trái yêu cầu chủ dự án                                          | -                 |

## 6. Tiêu chí xong

- `versions.json` có `latest_pre` cho ít nhất một sản phẩm thử (tsuscan) qua API; test máy chủ cho khuôn, quyền, không hạ, `download_unverified`.

## 7. Kết quả (phiên nhận điền)

- **Đã làm** (phiên website chính): mục 2 việc 1-3 XONG ở #676 (gộp `a9de80a5`). Bảng `AppVersionPre` (migration áp Neon TRƯỚC khi gộp, có
  bản sao lưu mã hoá), cùng đường `POST /api/versions/raise/<sp>/<kênh>` + cùng bí mật riêng, body `{"latest_pre","url"}`; chỉ kênh `github`;
  GitHub API xác nhận Release đúng thẻ, đã xuất bản, `prerelease=true`; không hạ (so gốc rồi `N`, đọc lại dưới khoá tư vấn); nhật ký
  `versions.raise_pre` cùng giao dịch. Bản kê không có bản thử giữ nguyên từng byte. Bộ đọc tsudisk/tsufiles/tsuscan/tsutmylink/
  `nang-ban-ke.py` đã rà: kênh chỉ có `latest_pre` (thiếu `latest`) bị bỏ qua, không khoá. Rà độc lập opus 2 lượt ĐẠT. Render live
  `a9de80a5`, `tsumind.com` `deploy-2026.12.15.9`; đo: bản kê 200 đủ 5 sản phẩm, đường nâng không token 401.
- **Ngày**: 15/12/2026
- **Ghi chú cho phiên gửi**: đã nhắn bộ quy ước thêm `--pre` (việc 4). Tiêu chí mục 6 (tsuscan có `latest_pre` trên production) đạt sau lượt
  `--pre` đầu tiên - phiếu giữ MỞ tới lúc đó. Hết lượt GitHub API ẩn danh (60/giờ/IP) ⇒ 409, lý do ghi "hết lượt gọi"; pipeline thử lại sau 1 giờ.
