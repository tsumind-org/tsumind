# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Không hiển thị nền tảng đã dừng phát triển trên website, app, README (con của HD-0151)

- **Mã phiếu**: HD-0193
- **Từ**: `tsumind-org/tsumind-standards` (phiên điều phối, 10/12/2026) - **Đến**: repo này
- **Thời điểm**: 10/12/2026
- **Trạng thái**: MỘT PHẦN 11/12/2026 (còn sync 13.79.0 + cổng CI, chờ ECO-e)
- **Ưu tiên / hạn**: cao - chủ dự án yêu cầu trực tiếp; làm ở lần phát hành/triển khai website kế
- **AKB**: không

## 1. Bối cảnh

Chủ dự án yêu cầu 10/12/2026: bỏ mọi nội dung/mô tả "Tạm dừng phát triển" của Linux/macOS/iOS ở MỌI dự án TsuMIND để giao diện gọn,
sạch, không có thẻ/modal/nội dung của hệ điều hành đã dừng. Bộ quy ước `13.79.0` (phiếu gốc HD-0151): ADR-0009 mục 2.4 điểm 2a,
`PRODUCT_POLICY.md` v7.1.0 **mục 5.1 điểm 4a**, cổng mới `.standards/scripts/check-nen-tang-dung.py`.

## 2. Việc cụ thể

- [ ] Đồng bộ bộ quy ước lên `13.79.0` (`./scripts/sync-standards.sh`).
- [ ] Website, giao diện app (Giới thiệu, Cài đặt, modal cập nhật/tải về), README, hồ sơ cửa hàng: chỉ giữ nền tảng đang phát triển
      (Windows, Android; Linux riêng Lotus Share). Gỡ thẻ, bảng, biểu tượng, modal, ghi chú, nút tải, lệnh `brew`/`apt`/`dnf` và dòng
      "Tạm dừng phát triển"/"Sắp có" của Linux/macOS/iOS.
- [ ] Danh sách nền tảng là MỘT mảng trong mã; chỉ thêm phần tử khi nền tảng bắt đầu được làm.
- [ ] GIỮ: bản kê phiên bản `paused: true`, Release/gói đã phát hành (không dẫn từ giao diện), nhật ký phiên bản đã viết.
- [ ] CI: `python3 -I .standards/scripts/check-nen-tang-dung.py <mã website> <tệp chuỗi app> README.md` (Lotus Share thêm
      `--cho-phep linux`); chỉ truyền mã nguồn, không `docs/`, không `dist/` minified; ngoại lệ ⇒ `--bo-qua <glob>` kèm lý do.
- [ ] Đổi danh sách nền tảng ⇒ phiếu `WEB` cho repo website chính để `tsumind.com/apps` đồng bộ.

## 6. Tiêu chí xong

- `check-nen-tang-dung.py` đạt trong CI; website/app/README không còn nội dung nền tảng đã dừng (ảnh chụp trang tải về); phiếu `WEB` đã
  gửi nếu danh sách nền tảng đổi.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: gỡ nền tảng đã dừng khỏi website tsumind.com (thẻ app, hàng nền tảng, tab modal tải, lệnh Homebrew, APT/DNF của app không làm Linux, đích macOS của khay cài gộp, ghi chú kênh ở `/apps`, mô tả trang chủ); danh sách nền tảng là `ADR0009_STOPPED` + `platforms` từng app; nhãn dự án ARCHIVED đổi 'Đã lưu trữ'. Cổng `check-nen-tang-dung.py --cho-phep linux` đạt 0 vi phạm (chạy tạm). Test ui 1274 + frontend 585 xanh.
- **Chưa làm**: sync `13.79.0` + bước CI - bản đó xoá `pro-themes.css`/điều khoản Pro làm 5 test Pro đỏ; làm sau ECO-e (gỡ Pro). Danh sách nền tảng công khai của sản phẩm không đổi ngoài việc bỏ nền tảng dừng.
- **Ngày**: 11/12/2026
- **Ghi chú cho phiên gửi**:
