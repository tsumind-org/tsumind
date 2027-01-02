# Nhận diện TsuMIND trên website

Chủ dự án chốt 02/01/2027. Tài liệu này ghi các lựa chọn đang áp dụng trên `tsumind.com` và lý do, để lần sửa sau
không phải quyết lại. Quy ước của cả hệ nằm ở `.standards/`; chỗ nào lệch thì bộ quy ước thắng.

## 1. Một tên duy nhất

- Chỉ dùng tên **TsuMIND**. Giao diện, mô tả, thẻ meta, dữ liệu có cấu trúc không nêu tên gọi nào khác và không có
  mục "tên gọi trước đây".
- Cách gọi: **"nền tảng cung cấp các giải pháp phần mềm"** (dạng ngắn: "nền tảng phần mềm TsuMIND"). Không dùng
  "hệ sinh thái" trên giao diện; "trong hệ sinh thái" viết thành "của TsuMIND".
- Câu mô tả chuẩn: "TsuMIND là nền tảng cung cấp các giải pháp phần mềm phục vụ công việc hằng ngày, tối ưu cho
  người Việt: ứng dụng, tiện ích và công cụ số đa nền tảng."
- Website không ghi họ tên, mã số thuế, số điện thoại, địa chỉ của cá nhân. Bên vận hành ghi là TsuMIND, liên hệ qua
  ba hộp thư chung trong `apps/frontend-main/lib/legal.ts`. Khi có thông tin tổ chức chính thức thì bổ sung ở đúng
  tệp đó; trước lúc ấy không ghi loại hình tổ chức hay mã số nào.
- Canh bằng test: `footerOperator.test.ts`, `gioiThieu.test.ts`, `hoSoTacGia.test.ts`, `siteFooter.test.ts`.

### Lớp máy còn mang tên cũ - GIỮ NGUYÊN

Những thứ dưới đây không phải nội dung giới thiệu mà là địa chỉ, mã định danh đã phát hành. Đổi là gãy bản đã cài,
nên giữ vô thời hạn và không hiển thị trên giao diện:

| Thứ                                                                      | Vì sao giữ                                     |
| ------------------------------------------------------------------------ | ---------------------------------------------- |
| `/.well-known/tsudev-release-jwks.json`, `/.well-known/tsudev/versions*` | bản đã cài và công cụ cập nhật đọc địa chỉ này |
| Tên miền cũ (issuer OIDC, rpID passkey, mã QR đăng nhập)                 | phiên đăng nhập và passkey đã đăng ký          |
| Mã gói winget/Scoop đã phát hành                                         | máy đã cài nhận cập nhật theo mã cũ            |
| Tuyên bố liên tục khoá ký (`key-continuity/*.json`), `security.txt`      | tài liệu đã ký, sửa là mất giá trị kiểm chứng  |
| Khoá `localStorage` của chế độ Sáng/Tối                                  | đổi là mất lựa chọn của người dùng             |

Giao diện dẫn tới khoá công khai bằng địa chỉ mới `/.well-known/tsumind-release-jwks.json` (cùng nội dung).

## 2. Tên sản phẩm

Quy tắc: **`Tsu` + một tên riêng, viết liền, viết hoa chữ đầu mỗi phần** (TsuFiles, TsuDisk). Trò chơi dùng tên
tiếng Việt có dấu, không gắn `Tsu`.

| Đang hiển thị | Tên theo quy tắc | Ghi chú                                      |
| ------------- | ---------------- | -------------------------------------------- |
| TsuTramon     | TsuTramon        | đã đúng                                      |
| TsuCwico      | TsuCwico         | đã đúng                                      |
| TsuSwico      | TsuSwico         | đã đúng                                      |
| TsuDisk       | TsuDisk          | đã đúng                                      |
| TsuFiles      | TsuFiles         | đã đúng                                      |
| TsuContact    | TsuContact       | đã đúng                                      |
| TsuScan       | TsuScan          | đã đúng                                      |
| TsuLich       | TsuLich          | đã đúng                                      |
| Tsu Guard     | TsuGuard         | bỏ dấu cách                                  |
| Tsu Tmy LINK  | TsuTmyLink       | bỏ dấu cách, bỏ chữ in hoa toàn bộ           |
| Lotus Share   | TsuShare         | đổi khi sản phẩm ra bản kế tiếp              |
| Sound dB      | TsuSound         | đổi khi sản phẩm ra bản kế tiếp              |
| La bàn        | TsuCompass       | đổi khi sản phẩm ra bản kế tiếp              |
| Quly Thu Chi  | TsuThuChi        | đổi khi sản phẩm ra bản kế tiếp              |
| Tsu 2015      | Tsu 2015         | ngoại lệ: trang lưu niệm, thuộc nhóm Lưu trữ |

Đổi tên hiển thị KHÔNG đổi mã gói, tên miền con, đường dẫn `/apps/<slug>` hay tên repo. Danh bạ
`packages/ui/src/lib/ecosystem.ts` chỉ đổi tên một sản phẩm sau khi website của chính sản phẩm đó đã đổi
(`AGENTS.md` B.1c); cho tới lúc đó cột "Đang hiển thị" là tên đúng.

## 3. Phân nhóm

Theo việc người dùng cần làm, khai ở `ECO_CATEGORY_LABEL`:

| Khoá      | Nhãn                | Sản phẩm                                          |
| --------- | ------------------- | ------------------------------------------------- |
| `system`  | Hệ thống            | TsuTramon, TsuCwico, TsuSwico, TsuDisk, Tsu Guard |
| `files`   | Tệp & tài liệu      | TsuFiles, TsuContact, TsuScan                     |
| `network` | Mạng & chia sẻ      | Lotus Share                                       |
| `work`    | Công việc & cá nhân | Tsu Tmy LINK, Quly Thu Chi, TsuLich               |
| `measure` | Đo lường            | Sound dB, La bàn                                  |
| `archive` | Lưu trữ             | Tsu 2015                                          |

Trò chơi là một mục riêng, đếm riêng, không cộng vào số ứng dụng. Nhóm Lưu trữ không đưa ra chân trang và không
tính vào số "ứng dụng đang phát triển".

## 4. Website sản phẩm và trang `/apps/<slug>`

Giữ cả hai, mỗi nơi một việc:

- `tsumind.com/apps/<slug>` là trang giới thiệu và tải về chính tắc: tệp cài có SHA-256 và chữ ký do máy chủ tạo,
  một nơi kiểm chứng duy nhất.
- `<tên>.tsumind.com` là nơi chạy ứng dụng web hoặc tài liệu riêng của sản phẩm. Tách tên miền con giữ cho mỗi sản
  phẩm một vùng lưu trữ và cookie riêng: lỗi ở một sản phẩm không chạm tới phiên đăng nhập hay dữ liệu của sản phẩm
  khác.

Nội dung giới thiệu ở hai nơi phải khớp; lệch thì sửa ở website sản phẩm trước, danh bạ ở đây theo sau.

## 5. Nội dung

- Không dùng: "mã nguồn mở", "miễn phí", "không quảng cáo", "không tài khoản", "không telemetry"
  (`noiDungGioiThieu.test.ts`).
- Tuyên bố về dữ liệu chỉ viết điều kiểm chứng được và theo từng sản phẩm, ví dụ "xử lý trên thiết bị" cho tính
  năng thật sự chạy cục bộ. Không viết cam kết tuyệt đối cho cả nền tảng.
- Ghi công và giấy phép của dự án gốc chỉ ghi ở trang chi tiết của sản phẩm kế thừa, ở dạng thông tin pháp lý,
  không dùng làm lời giới thiệu. `LICENSE`, `NOTICE` trong từng repo giữ nguyên.
- Website không có mục kêu gọi ủng hộ. Trang Giới thiệu nói TsuMIND làm gì và theo nguyên tắc nào, không nói về
  nguồn kinh phí.
- Trò chơi: mô tả theo hướng sản phẩm đang phát triển, không dùng lời mời tải hay mời chơi, không ghi trạng thái
  cấp phép.

## 6. Đường dẫn

Đường dẫn công khai dùng tiếng Anh, chữ thường, gạch nối (`/apps`, `/install`, `/security`). Ba đường dẫn tiếng Việt
còn lại (`/gioi-thieu`, `/ho-tro`, `/hop-tac`) chuyển sang `/about`, `/support`, `/partners` ở một đợt riêng, địa chỉ
cũ chuyển hướng vĩnh viễn.
