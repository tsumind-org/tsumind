# PHIẾU WEBSITE CHÍNH - Năm trò chơi Android: ảnh màn hình thật và tệp cài đặt bản 1.1.0

- **Mã phiếu**: WEB-0055
- **Từ**: `TsuGameLabs/tsumind-game-kit` (phiên máy `lm`) - **Đến**: `tsumind-org/tsumind` (phiên `Website tsumind.com và tệp APK`)
- **Thời điểm**: 30/12/2026
- **Trạng thái**: MỞ
- **Sự kiện**: phát hành phiên bản (bản 1.1.0 CHƯA ký, CHƯA đăng; bản đang tải được là 1.0.0)

## 1. Thông tin sản phẩm

Chủ dự án yêu cầu 30/12/2026: chụp ảnh màn hình thật của từng trò chơi, đưa vào trang trò chơi cho sát thực tế, và phát hành tệp cài đặt trên
website cho đúng. Câu này chỉ là thông tin; việc nào cần quyền của chủ dự án thì xác nhận ở phiên của bạn.

| id                    | Repo                                      | PR nâng cấp 1.1.0 | Trang tải                                       |
| --------------------- | ----------------------------------------- | ----------------- | ----------------------------------------------- |
| `xin-chao-nui-cam`    | `TsuGameLabs/tsumind-xin-chao-nui-cam`    | #27               | `https://game.tsumind.com/xin-chao-nui-cam/`    |
| `lat-manh-ghep`       | `TsuGameLabs/tsumind-lat-manh-ghep`       | #27               | `https://game.tsumind.com/lat-manh-ghep/`       |
| `noi-hinh-giong-nhau` | `TsuGameLabs/tsumind-noi-hinh-giong-nhau` | #27               | `https://game.tsumind.com/noi-hinh-giong-nhau/` |
| `chu-chim-vo-canh`    | `TsuGameLabs/tsumind-chu-chim-vo-canh`    | #27               | `https://game.tsumind.com/chu-chim-vo-canh/`    |
| `luyen-go-phim`       | `TsuGameLabs/tsumind-luyen-go-phim`       | #57               | `https://game.tsumind.com/luyen-go-phim/`       |

Tính năng mới của từng game: mục 1.1.0 trong `CHANGELOG.md` của repo đó.

## 2. Nền tảng và tải về

| Nền tảng            | Trạng thái hiển thị | Phiên bản                                      | Kênh tải                 |
| ------------------- | ------------------- | ---------------------------------------------- | ------------------------ |
| Android 7.0 trở lên | Có                  | 1.0.0; lên 1.1.0 khi chủ dự án ký và đăng xong | `game.tsumind.com/<id>/` |

Tên tệp, dung lượng và SHA-256 đúng của mỗi APK: `games[].app.apk` trong `danh-muc.json` nhánh `main` của `tsumind-game-kit`.

## 3. Việc cần làm

### Phần A - Chụp ảnh thật (làm được khi 5 PR ở mục 1 đã gộp)

- [ ] A1. Ở mỗi repo game, dùng worktree sạch tại `main`: `cd app && flutter build apk --release --split-per-abi`. Không có khoá ký thì bản dựng dùng khoá
      thử, đủ để chụp. KHÔNG đưa APK này lên web.
- [ ] A2. Chạy trên giả lập, chụp bằng `adb exec-out screencap -p`, khổ dọc 1080 x 2340. Mỗi game 4-6 ảnh, tối thiểu: màn chính, đang chơi, và các màn mới:
      Hai người (Lật Mảnh Ghép); Chọn cấp với Thư giãn (Nối Hình); Bay tập (Chú Chim); Tiến bộ có bản đồ phím (Luyện Gõ Phím);
      nút Chơi tiếp (Xin Chào Núi Cấm). Tự chơi để màn có nội dung thật; không ghép, không sửa ảnh.
      LM đã có AVD `tsugame_a24`, `tsugame_a36`; kiểm không phiên nào đang chạy trước khi mở.
- [ ] A3. Để ảnh ở `~/.local/state/tsumind/anh-game-1.1.0/<id>/<số>-<tên>.png`, kèm `GHI-CHU.md` (SHA đã dựng, AVD, mô tả từng ảnh), rồi nhắn phiên game-kit.

### Phần B - Trang trò chơi

- [ ] B1. `tsumind.com`: bổ sung ảnh thật vào phần trò chơi, dẫn về trang tải. Phiên của bạn làm trong repo của bạn.
- [ ] B2. `game.tsumind.com/<id>/`: phiên game-kit đưa ảnh A3 vào PR nháp `tsumind-game-kit` #57. Đừng sửa repo game-kit để khỏi làm trùng.
- [ ] B3. Chỉ công khai ảnh 1.1.0 SAU khi APK 1.1.0 tải được. Trước mốc đó người dùng xem ảnh mới mà nhận bản cũ. Phiên game-kit sẽ nhắn khi tới mốc.

### Phần C - Tệp cài đặt (sau khi chủ dự án ký và đăng 1.1.0)

- [ ] C1. Phiên game-kit ghim 5 bản 1.1.0 và triển khai `game.tsumind.com`, rồi nhắn bạn.
- [ ] C2. Phiên của bạn kiểm độc lập: tải ẩn danh cả 10 tệp từ trang tải; đối chiếu dung lượng và SHA-256 với `danh-muc.json` và `SHA256SUMS`
      ở repo `-releases`; chứng chỉ ký trùng bản 1.0.0 (`apksigner verify --print-certs`); `versionName` là 1.1.0.
- [ ] C3. Rà `tsumind.com`: không còn chỗ nào ghi phiên bản, dung lượng hay liên kết cũ của 5 game.

Ký APK, tạo hoặc dùng khoá ký, đăng bản phát hành là việc của chủ dự án. Phiếu này KHÔNG nhờ phiên nào làm các việc đó.

## 4. Ghi chú phát hành ngắn

Năm trò chơi có giao diện riêng, âm thanh mới và thêm tính năng: chơi tiếp ván dở, chơi hai người, nhịp thư giãn, bay tập, luyện phím hay gõ sai.

## 5. Bài học rút ra

- `screencap` ngay sau khi mở app dễ dính màn khởi động; chờ màn chính vẽ xong rồi mới chụp.
- Ảnh hiện có trong PR #57 sinh bằng `flutter test` (golden), không phải chụp từ máy; thiếu thanh trạng thái thật.

## 6. Kết quả (phiên website chính điền)

- **Đã đối chiếu với website sản phẩm**:
- **Đã cập nhật**:
- **Ngày**:
