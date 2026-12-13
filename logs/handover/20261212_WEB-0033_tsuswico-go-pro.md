# PHIẾU WEBSITE CHÍNH - TsuSwico: gỡ TsuMIND Pro, chỉ còn liên kết Ủng hộ

- **Mã phiếu**: WEB-0033
- **Từ**: `tsumind-org/tsuswico` (phiên tsuswico-42, Phase GP1, HD-0099) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 20:20 12/12/2026
- **Trạng thái**: ĐÃ XONG (13/12/2026, không cần đổi mã)
- **Sự kiện**: đổi thông tin

## 1. Thông tin sản phẩm

| Trường            | Giá trị                                                                                                                                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tên hiển thị      | TsuSwico (không đổi)                                                                                                                                                                                                                                                     |
| Repo              | `tsumind-org/tsuswico`                                                                                                                                                                                                                                                   |
| Website sản phẩm  | `https://swico.tsumind.com` - đã lên; chân trang bỏ khối "TsuDEV Pro", chỉ còn liên kết `tsumind.com/ung-ho?app=tsuswico` (sau khi PR GP1 gộp + deploy)                                                                                                                  |
| Thay đổi sản phẩm | Gỡ hẳn tài khoản + quyền lợi Pro: không còn lệnh `swico login/logout/account`, không kết nối `tsudev.com`; kết nối mạng duy nhất là kiểm tra phiên bản. CLI không có nút Ủng hộ (`na`, mục 3.7) và không có lối mở URL ra ngoài app (mục 3.9, test `LoiRaNgoaiAppTests`) |

## 2. Việc cần làm ở website chính

- [x] Thẻ app TsuSwico trên `/apps`: bỏ mọi nhắc "Pro"/"tài khoản" nếu có; mô tả: miễn phí, mã nguồn mở, không tài khoản, ngoại tuyến.
- [x] Liên kết `/pro?app=tsuswico` (nếu còn trên trang `/pro`, danh sách app Pro) - gỡ mục TsuSwico.

## 3. Bằng chứng

- PR `tsumind-org/tsuswico` GP1 (feat/gp1-go-pro); `PRIVACY.md` mới; 240 test PASS.

## 4. Bài học rút ra

- Mô-đun Pro tách thư mục riêng (`Core/Pro/`, `Program.Pro.cs`, `ProAdapters.cs`) nên gỡ trọn không chạm lõi quét; chỉ cần di dời `SystemBrowser`
  (mở báo cáo cục bộ ở quyền thường) sang tệp riêng trước khi xoá.

## 5. Kết quả (phiên website chính điền)

- **Đã làm**: production `/apps` 13/12: thẻ TsuSwico không có chữ "Pro"/"tài khoản" (cả trang 0 lần "Pro"); `/pro` 308 về `/ung-ho` (test `noPro.test.ts`); `swico.tsumind.com` 200; không cần đổi mã; tagline giữ "dữ liệu không rời khỏi máy" (đúng ngoại tuyến, không tài khoản)
- **Ngày**: 13/12/2026
