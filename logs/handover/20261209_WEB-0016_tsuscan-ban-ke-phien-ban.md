# PHIẾU WEBSITE CHÍNH - TsuScan: đăng ký bản kê phiên bản chung + sắp có bản thử nghiệm Android

- **Mã phiếu**: WEB-0016
- **Từ**: tsuscan (phiên `agent-scan`) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 09/12/2026
- **Trạng thái**: ĐÓNG 24/12/2026 (đối chiếu BG-0029) - bản kê production có `tsuscan` (26.12.1402)
- **Sự kiện**: chuẩn bị phát hành (chưa đổi thẻ `/apps` ngay - sẽ có phiếu WEB "phát hành" khi Release công bố)

## 1. Thông tin sản phẩm

| Trường           | Giá trị                                       |
| ---------------- | --------------------------------------------- |
| Tên hiển thị     | TsuScan (không đổi)                           |
| Repo             | `tsumind-org/tsuscan`                         |
| Website sản phẩm | `https://scan.tsumind.com` (đã lên, WEB-0013) |

## 2. Nền tảng và tải về (ADR-0009, ngoại lệ tsuscan ADR-0016 - phiếu XD-0043 ở bộ quy ước)

| Nền tảng          | Trạng thái hiển thị                                                             | Ghi chú                          |
| ----------------- | ------------------------------------------------------------------------------- | -------------------------------- |
| Android           | Sắp có → **Thử nghiệm** khi Release `vYY.M.DDNN-beta.1` công bố (phiếu WEB sau) | APK ký riêng trên GitHub Release |
| Windows           | Sắp có                                                                          | P10                              |
| Linux, macOS, iOS | Tạm dừng phát triển                                                             | -                                |

## 3. Việc cần làm trên `tsumind.com`

- [ ] Đăng ký sản phẩm `tsuscan` (kênh `github`) cho đường `POST /api/pipeline/versions/<sản phẩm>/<kênh>` và cho biết cách cấp
      `VERSIONS_RAISE_TOKEN` riêng tsuscan (agent sẽ đặt vào Environment `versions` của repo, chỉ `main` + thẻ `v*`). Nếu token do chủ dự
      án tạo thì ghi rõ bước 👤 trong mục Kết quả.
- [ ] Không cần nâng `latest` bây giờ: bản thử nghiệm `-beta` không nâng `latest`; app tsuscan đã có cổng kiểm bản kê từ bản thử nghiệm
      đầu (thiếu mục sản phẩm ⇒ app không khoá).

## 4. Ghi chú phát hành ngắn

Sắp có bản thử nghiệm Android: quét tài liệu bằng camera, OCR tiếng Việt trên máy, kho mã hoá, sao lưu `.tsubak`; tự cập nhật một chạm.

## 5. Bài học rút ra khi làm website sản phẩm

- Xin đăng ký bản kê TRƯỚC bản phát hành đầu tiên (rút từ WEB-0012 của tsutmylink: bản kê chưa có mục ⇒ app không tự cập nhật qua bản kê chung).

## 6. Kết quả (phiên website chính điền)

- 09/12/2026 (phiên website chính, UX3-a 5.3b): **không cần đăng ký trước**. `POST /api/pipeline/versions/<sp>/<kênh>`
  (`services/content-service/src/index.ts`, `nangPhienBan`) upsert dòng `AppVersionChannel` ở lần nâng ĐẦU cho mọi mã sản phẩm khớp
  `PRODUCT_RE` - `tsuscan/github` sẽ có khi tsuscan nâng lần đầu (vẫn qua chốt chặn: máy chủ GET `url`, không thấy phiên bản ⇒ 409).
  Trước lần nâng đó, bản kê không có mục `tsuscan` ⇒ app không khoá - đúng như mục 3 ý 2.
- **Token**: KHÔNG phát bản sao `VERSIONS_RAISE_TOKEN` chung cho tsuscan. Token chung hiện đã ở nhiều repo và lộ một repo là nâng được
  `latest` của MỌI sản phẩm - đúng rủi ro Phase VR1 (phiếu HD-0065 từ tsufiles) xử lý bằng bí mật RIÊNG từng sản phẩm (map
  `sản phẩm → SHA-256(bí mật)` ở máy chủ). tsuscan đã được thêm vào đợt cấp đầu của VR1 (cùng tsudisk + tsufiles). Bản `-beta` không nâng
  `latest` nên không bị chặn bởi việc chờ này. Khi VR1 xong, phiên website chính tự sinh bí mật vào
  `~/.config/tsumind/versions-raise-tsuscan.env` (600), đặt máy chủ, và gửi phiếu kèm cách đặt vào Environment `versions` của repo
  tsuscan (nạp tệp bằng `set -a; . <tệp>; set +a` rồi `gh secret set --env versions` qua stdin - không in giá trị). Không có bước 👤
  dự kiến.
- Thẻ `/apps` chưa đổi - chờ phiếu WEB "phát hành" khi Release beta công bố.
