# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Khoá S3 hẹp cho bucket media (Cloudflare R2)

- **Mã phiếu**: XD-0078
- **Từ**: tsumind (phiên UX3-e) - **Đến**: chủ dự án (kho `tsu-kv`) + repo tsumind
- **Thời điểm**: 18/12/2026
- **Trạng thái**: HOÀN THÀNH (18/12/2026: khoá S3 hẹp đã tạo và đặt ở Render, #731 gộp, nosniff thêm, token gốc tạm đã thu hồi)
- **Ưu tiên / hạn**: cao - chặn gộp PR #731 và chặn tải ảnh ở production
- **AKB**: không

## 1. Bối cảnh

UX3-e cần khoá S3 (Object Read & Write) HẸP theo bucket `tsumind-media` để đặt `S3_MEDIA_ACCESS_KEY`/`S3_MEDIA_SECRET_KEY` ở Render. Hôm 17/12 bó token gốc Cloudflare (`cloudflare-tsumind-tao-token`) đã tạo bucket + miền `media.tsumind.com`. Phiên này `tsu-kv liet-ke` chỉ còn hai bó: `cloudflare-tsumind-chi-doc` (chỉ đọc) và `saoluu-lm`. Bó tạo token gốc không còn (hết hạn hoặc đã thu hồi), nên agent không tạo được khoá S3 hẹp.

## 2. Việc / đề xuất cụ thể

- [ ] Chủ dự án nạp lại bó token gốc Cloudflare (`tsu-kv dat-khoa`, hạn <= 30 ngày, quyền tạo token R2) - hoặc tự tạo khoá S3 hẹp bucket `tsumind-media` (Object Read & Write) và nạp vào kho.
- [ ] Agent đặt `S3_MEDIA_ACCESS_KEY`/`S3_MEDIA_SECRET_KEY` ở Render (qua stdin), kiểm presign + confirm thật, rồi gộp PR #731.
- [ ] Agent tạo Transform Rule `X-Content-Type-Options: nosniff` cho `media.tsumind.com` và thêm origin `https://tsumind.com` vào CORS bucket nếu cần (hiện chỉ `https://console.tsumind.com`, đủ cho Studio ở console).

## 3. Bằng chứng

- PR #731 (backend + console), nhánh `feat/ux3e-presign-anh`; `render.yaml` đã khai `S3_MEDIA_*`.
- Tài khoản R2 của bucket trùng `R2_HOST` trong `apps/console/proxy.ts` nên CSP `connect-src` đã đủ.

## 4. Bài học rút ra

- Token gốc hạn ngắn hết trước khi phần mã xong thì việc cấp khoá bị chặn: tách việc "tạo hạ tầng" và "đặt khoá" thành hai bước gần nhau, hoặc ghi hạn token gốc vào STATE để phiên sau biết.

## 5. Phương án và lý do

| Phương án                    | Ưu                              | Nhược              | Bên đề xuất |
| ---------------------------- | ------------------------------- | ------------------ | ----------- |
| Nạp lại token gốc ngắn hạn   | Agent tự làm hết, khoá hẹp nhất | Chủ dự án phải nạp | agent       |
| Chủ dự án tự tạo khoá S3 hẹp | Không cần token gốc             | Thủ công           | agent       |

## 6. Tiêu chí xong

- Presign + confirm chạy thật ở production với ảnh WebP; ảnh sai loại bị xoá; `media.tsumind.com` có `nosniff`.
