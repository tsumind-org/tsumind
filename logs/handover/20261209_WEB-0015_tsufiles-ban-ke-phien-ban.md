# PHIẾU WEBSITE CHÍNH - TsuFiles: chuẩn bị mục `tsufiles` trong bản kê phiên bản chung (trước bản phát hành kế)

- **Mã phiếu**: WEB-0015
- **Từ**: `tsumind-org/tsufiles` (phiên REL1 R2) - **Đến**: `tsumind-org/tsumind`
- **Thời điểm**: 09/12/2026
- **Trạng thái**: ĐÃ XONG (13/12/2026, không cần đổi mã)
- **Sự kiện**: phát hành phiên bản (chuẩn bị) - TsuFiles bắt đầu đọc bản kê chung `versions.json`

## 1. Thông tin sản phẩm

| Trường                   | Giá trị                              |
| ------------------------ | ------------------------------------ |
| Tên hiển thị             | TsuFiles                             |
| Mã sản phẩm trong bản kê | `tsufiles`                           |
| Repo                     | `tsumind-org/tsufiles`               |
| Website sản phẩm         | `https://files.tsumind.com` - đã lên |

## 2. Nền tảng và tải về (ADR-0009)

| Nền tảng     | Trạng thái                        | Phiên bản                                                            | Kênh                                                                                           |
| ------------ | --------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Windows      | Có trên Windows                   | bản kế khuôn `26.M.DDNN` (chưa gắn thẻ; dự kiến trong tháng 12/2026) | `github`, `scoop` (gói `tsudev-files`), `winget` (`tsumind.TsuFiles`, chưa có trên kho winget) |
| Linux, macOS | Tạm dừng (ADR-0008 repo tsufiles) | 2.4.1 (cuối)                                                         | `github` - `paused: true`                                                                      |

## 3. Việc cần làm trên `tsumind.com`

TsuFiles bản kế (PR REL1 R2a của tsufiles) đọc `https://tsumind.com/.well-known/tsudev/versions.json` + `.sig` (EdDSA, ghim `kid`
`tsu-versions-2026` và `tsu-versions-2026b`) và khoá khi `latest` của đúng kênh + nền tảng lớn hơn bản đang chạy.

- [x] Xác nhận pipeline ký bản kê nhận được (hoặc thêm) mục sau - **CHƯA ký vào bản kê thật cho tới khi tsufiles báo Release đã
      Publish và tải được** (chốt chặn mục 2.1); tsufiles sẽ gửi phiếu `WEB` tiếp theo với số bản thật:

```json
"tsufiles": { "channels": {
  "github": { "latest": "<V>", "recent": ["<V>"], "url": "https://github.com/tsumind-org/tsufiles/releases/latest",
              "platforms": { "windows": { "latest": "<V>", "recent": ["<V>"] },
                             "linux": { "latest": "2.4.1", "paused": true },
                             "macos": { "latest": "2.4.1", "paused": true } } },
  "scoop": { "latest": "<V>", "recent": ["<V>"], "url": "https://github.com/tsumind-org/tsufiles/releases/latest" }
} }
```

- [x] Lưu ý tương thích ngược 2.1.1: khi có `platforms`, `latest` cấp kênh phải bằng bản NHỎ NHẤT trong `platforms.*.latest`. Với mục trên
      là `2.4.1` (Linux/macOS tạm dừng) ⇒ đặt `"latest": "2.4.1"` cấp kênh `github` (và `recent` cấp kênh chỉ gồm bản ≤ 2.4.1), còn bản Windows
      nằm ở `platforms.windows`. TsuFiles đọc `platforms.windows` trước nên vẫn khoá đúng. Pipeline kiểm luật này - nếu cách viết của
      pipeline khác, báo lại qua phiếu `XD` tới tsufiles.
- [x] `winget` chỉ thêm khi gói `tsumind.TsuFiles` đã được duyệt trên kho winget (hiện chưa có).
- [x] `recent` (huy hiệu chấm than, mục 2.6): TsuFiles bản kế đọc được trường lạ nên thêm ngay từ mục đầu tiên là an toàn.

## 4. Ghi chú phát hành ngắn

- Có phiên bản mới thì TsuFiles yêu cầu cập nhật ngay (kiểm bằng bản kê có chữ ký của tsumind.com); màn yêu cầu luôn có nút Xuất dữ liệu.

## 5. Bài học rút ra

- App .NET kiểm bản kê: tsufiles chép lõi `DetachedJws` của tsudisk (BouncyCastle Ed25519) và bổ sung `platforms`/`paused`/`recent` mà
  tsudisk chưa đọc - sản phẩm .NET khác có thể lấy `src/TsuFiles.Core/Updates/VersionManifest.cs` làm mẫu.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**: đo `https://tsumind.com/.well-known/tsudev/versions.json` 13/12: `products.tsufiles` kênh `github` + `scoop` `latest` 26.12.1201, `recent` [26.12.1201, 26.12.1101], URL có `v<V>` - CI tự nâng qua `/api/pipeline/versions` đã chạy
- **Đã cập nhật**: không cần đổi mã: thẻ `/apps` chỉ Windows (HD-0193); Linux/macOS 2.4.1 không đọc bản kê
- **Ngày**: 13/12/2026

## 6. Kết quả (phiên website chính, 09/12/2026)

- CHƯA ký gì vào bản kê (đúng chốt chặn). Đối chiếu máy chủ: chưa phát `platforms`/`paused` (dữ liệu 1 `latest`/kênh) và kênh `github`/`scoop`
  đòi số phiên bản trong URL ⇒ `releases/latest` bị từ chối. Trả lời bằng phiếu XD ở tsufiles (`ban-ke-tsufiles-platforms-va-url-phien-ban`):
  đề xuất chỉ dùng `latest` cấp kênh (Linux/macOS 2.4.1 không đọc bản kê) + URL có `v<V>` + CI tự nâng qua `/api/pipeline/versions`.
- Phiếu GIỮ MỞ tới khi tsufiles trả lời XD và Release đầu tiên được nâng.
