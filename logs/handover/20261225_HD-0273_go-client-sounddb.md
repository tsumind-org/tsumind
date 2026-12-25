# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Gỡ client đăng nhập của Sound Db

- **Mã phiếu**: HD-0273
- **Từ**: tsumind-org/tsumind-standards (phiên điều phối) - **Đến**: tsumind-org/tsumind
- **Thời điểm**: 25/12/2026
- **Trạng thái**: ĐANG LÀM
- **Ưu tiên / hạn**: thấp - làm khi tiện, sau khi website Sound Db bản mới đã lên production
- **AKB**: không

## 1. Bối cảnh

`sound-db` #130 đã gộp: website và máy chủ Sound Db bỏ hẳn đăng nhập (ADR-0013 của `sound-db`, theo ADR-0008). Không còn mã nào của Sound Db gọi
`/oidc/*`. Client của Sound Db trong bảng `OAuthClient` thành thừa: còn để lại thì vẫn có một địa chỉ chuyển hướng được tin mà không ai dùng.

## 2. Việc / đề xuất cụ thể

- [x] Đợi `https://sound.tsumind.com/dang-nhap` trả 301 về trang chủ (phiếu gốc ghi `/login`, đường này không có ở Sound Db). Đo 25/12/2026: đạt.
- [x] Mã client: `sounddb` (cấu hình cũ của `sync-api`; `/oidc/auth` nhận ra mã này). Xem trong `OAuthClient` các dòng có địa chỉ chuyển hướng thuộc `sound.tsumind.com` hay `sound.tsudev.com`. Mã dòng lấy từ bảng, phiên gửi không đọc
      được cơ sở dữ liệu này nên không khẳng định tên.
- [ ] Vô hiệu trước (bỏ địa chỉ chuyển hướng), theo dõi nhật ký 7 ngày, không có lượt gọi thì gỡ dòng và phiên còn sống của client đó.
- [ ] Gỡ tên Sound Db khỏi danh sách "ứng dụng đã kết nối" nếu trang tài khoản còn hiện.

## 3. Bằng chứng

- `sound-db` commit `9f12059b2` (PR #130) gỡ route đăng nhập; PR #131 gỡ công tắc ngoại tuyến.
- Bản app đã phát hành từ 26.12.1101 không gọi các route đó.

## 4. Bài học rút ra

- Gỡ đăng nhập ở sản phẩm là việc hai đầu: phía sản phẩm gỡ xong thì phía cấp danh tính phải thu lại client.

## 5. Phương án và lý do (bắt buộc với phiếu XD)

Không áp dụng (phiếu HD).

## 6. Tiêu chí xong

- Không còn client nào trỏ về tên miền Sound Db.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: dùng cơ chế của XD-0017 thay cho bỏ địa chỉ chuyển hướng: báo trước ở `/privacy` và trang Ứng dụng kết nối, tới 25/01/2027 máy chủ từ
  chối đăng nhập, xoá quyền, token, mã cài đặt của `sounddb` và tắt client (`retiredClients.ts`). Trước ngày đó không xoá gì. Còn chờ: đo sau 25/01/2027.
- **Ngày**: 25/12/2026
