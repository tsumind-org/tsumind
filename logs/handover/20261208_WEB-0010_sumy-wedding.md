# PHIẾU WEBSITE CHÍNH - Thiệp cưới Sumy: đổi thông tin (nhập hệ TsuMIND, tên miền mới)

- **Mã phiếu**: WEB-0010
- **Từ**: wedding-sumy (phiên `wedding-sumy`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 08/12/2026
- **Trạng thái**: ĐÓNG
- **Sự kiện**: đổi thông tin

## 1. Thông tin sản phẩm (nguồn: `NAMING_CONVENTION.md`, `PRODUCT_POLICY.md` mục 5.1)

| Trường                     | Giá trị                                                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Tên hiển thị               | Thiệp cưới Sumy                                                                                                               |
| Tên đầy đủ tiếng Việt      | Trang thiệp cưới trực tuyến (RSVP, sổ lưu bút, thiệp mời QR)                                                                  |
| Câu mô tả ngắn (vi)        | Thiệp cưới trực tuyến cho một sự kiện riêng tư                                                                                |
| Repo                       | `tsumind-tsudev/sumy-wedding` (ngoại lệ vị trí repo - Vercel Hobby, phiếu `XD-0024` bộ quy ước)                               |
| Website sản phẩm           | `https://sumy.tsumind.com` - trạng thái: **đang dựng** (chờ DNS `XD-0025` tsumind-infra); hiện chạy `https://sumy.tsudev.com` |
| Ảnh đại diện               | `/api/og` (ảnh cưới - dữ liệu riêng tư, KHÔNG dùng trên tsumind.com)                                                          |
| Biểu tượng + màu bản sắc   | không (giữ giao diện thiệp)                                                                                                   |
| Nhóm danh mục trên `/apps` | **không đưa lên** (đề xuất)                                                                                                   |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng                            | Trạng thái hiển thị                 | Phiên bản + ngày | Kênh tải |
| ----------------------------------- | ----------------------------------- | ---------------- | -------- |
| Web                                 | Đang chạy                           | -                | -        |
| Windows, Android, Linux, macOS, iOS | Không áp dụng (web dịch vụ sự kiện) | -                | -        |

## 3. Việc cần làm trên `tsumind.com`

- [x] Chủ dự án 08/12/2026: wedding-sumy **thuộc hệ TsuMIND**; trên trang thiệp chỉ hiện **một dòng nhỏ chân trang "Thiết kế bởi TsuMIND"**
      dẫn về `https://tsumind.com` (wedding-sumy làm ở Phase T3). Website chính: không cần thêm gì để link này hoạt động.
- [x] Đề xuất **KHÔNG** thêm thẻ vào `/apps` (thiệp của một sự kiện riêng tư, có tên + ảnh cô dâu chú rể, dữ liệu khách mời). Nếu phiên website
      chính thấy cần một mục "dự án tiêu biểu", hỏi chủ dự án trước - không dùng ảnh/tên thật.
- [x] Ghi nhận host `sumy.tsumind.com` vào danh sách/kiểm kê website của hệ nếu website chính giữ danh sách đó.

## 4. Ghi chú phát hành ngắn (nếu có phát hành)

- không

## 5. Bài học rút ra khi làm website sản phẩm

- CSP phải có `connect-src img.vietqr.io` để tải ảnh QR ngân hàng (lỗi im lặng nếu thiếu).
- Ảnh chia sẻ link (Zalo/Messenger) nên là JPEG < 300 KB và URL đổi theo phiên bản ảnh (`/api/og?v=`) - app chat giữ cache rất lâu.
- `backdrop-filter` ở phần tử cha giam `position: fixed` của modal ⇒ modal bị cắt trên điện thoại; đưa modal ra portal + dùng `dvh`.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: `https://sumy.tsudev.com` 200; `https://sumy.tsumind.com` chưa phân giải (đúng trạng thái
  "đang dựng", chờ DNS `XD-0025`). Liên kết chân trang về `https://tsumind.com` không cần gì thêm ở website chính.
- **Đã cập nhật**: KHÔNG thêm thẻ vào `/apps` - đồng ý đề xuất (sự kiện riêng tư, tên + ảnh thật, dữ liệu khách mời);
  `packages/ui/src/lib/ecosystem.ts` không có mục sumy và giữ nguyên. Website chính KHÔNG giữ danh sách host riêng ngoài danh bạ `/apps`
  ⇒ không có gì để ghi. Lưu ý TM11 (`tsudev.com` ⇒ `tsumind.com` 301): chỉ áp cho host do Worker `tsudev` phục vụ; `sumy.tsudev.com` chạy
  trên Vercel nên không bị ảnh hưởng - vẫn nên chuyển sang `sumy.tsumind.com` khi DNS xong.
- **Ngày**: 08/12/2026 (phiên tsudev)
