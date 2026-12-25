# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - La bàn cần trang quyền riêng tư trên tsumind.com để nộp Google Play

- **Mã phiếu**: XD-0105
- **Từ**: tsumind-org/app-la-ban (máy `vp`) - **Đến**: tsumind-org/tsumind
- **Thời điểm**: 26/12/2026
- **Trạng thái**: HOÀN THÀNH - `deploy-2026.12.26.3`, đo 200 ngày 26/12/2026
- **Ưu tiên / hạn**: cao - chặn tờ An toàn dữ liệu của Google Play
- **AKB**: không

## 1. Bối cảnh

La bàn sắp nộp Google Play với mã gói mới `com.tsumind.laban`. `STORE_SUBMISSION.md` mục 1.1 buộc hồ sơ dùng địa chỉ `https://tsumind.com/privacy/<ma>`. Cùng việc với XD-0099 của TsuLich.

## 2. Việc / đề xuất cụ thể

- [ ] Thêm trang `https://tsumind.com/privacy/compass`, trả 200, không cần đăng nhập, có trong sitemap.
- [ ] Nội dung khớp `https://compass.tsumind.com/privacy/`. Nguồn: `web/landing/src/i18n/noi-dung.ts` mục `rieng` của app-la-ban, commit `459029a`.

Các ý phải có, vì tờ khai An toàn dữ liệu dựa vào đó:

- Không tài khoản, quảng cáo, thống kê hay giám sát thiết bị. Điểm mốc và vị trí chỉ nằm trong máy, điểm mốc được mã hoá.
- Mạng chỉ dùng để kiểm bản mới ở tsumind.com và tải ô bản đồ từ `compass-map.tsumind.com`.
- Máy chủ bản đồ thấy địa chỉ IP và vùng bản đồ được yêu cầu; chúng tôi không lưu nhật ký các yêu cầu này. Cloudflare có thể giữ dữ liệu vận hành và sự kiện bảo mật theo thời hạn của họ.
- Các bản thử từ 0.1.0-beta.5 đến 0.1.0-beta.17 có gửi dữ liệu bảo mật kỹ thuật: giữ nguyên phần này như trang gốc.
- Quyền: vị trí và máy ảnh chỉ hỏi khi dùng tính năng; hình máy ảnh chỉ hiển thị.
- Liên hệ: `privacy@tsumind.com`.

## 3. Bằng chứng

- 26/12/2026: `https://tsumind.com/privacy/compass` trả 404; `https://compass.tsumind.com/privacy/` trả 200.

## 4. Bài học rút ra

- Không có bài học mới, xem XD-0099.

## 5. Phương án và lý do (bắt buộc với phiếu XD)

| Phương án               | Ưu                                                | Nhược                        | Bên đề xuất |
| ----------------------- | ------------------------------------------------- | ---------------------------- | ----------- |
| Trang riêng như TsuLich | Đúng chuẩn, đã có mẫu `pages/privacy/tsulich.tsx` | Phải giữ hai trang khớp nhau | app-la-ban  |

## 6. Tiêu chí xong

- Địa chỉ trên trả 200 với nội dung của La bàn.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**: trang `pages/privacy/compass.tsx`, sitemap, test giữ các ý ở mục 2. Đã triển khai `deploy-2026.12.26.3` (#838), `https://tsumind.com/privacy/compass` trả 200.
- **Ngày**: 26/12/2026
