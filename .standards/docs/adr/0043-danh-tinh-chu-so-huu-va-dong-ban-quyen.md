# ADR-0043: Danh tính chủ sở hữu - tên commit, dòng bản quyền, email liên hệ

- **Trạng thái**: ĐÃ CHẤP NHẬN - chủ dự án chốt 22/12/2026 (phiếu `HD-0243`, trước là HD-0242), ủy quyền thực hiện 23/12/2026
- **Ngày**: 23/12/2026
- **Sửa**: [ADR-0032](0032-tac-gia-commit-la-chu-du-an.md) mục 2.1 (chỉ `user.name`), `ECOSYSTEM_IDENTITY.md` mục 2.3 và 3
- **Không thay**: email tác giả commit, vai trò tài khoản, khoá ký (ADR-0032), tên nhà phát hành trong gói đã phát hành

## 1. Bối cảnh

Rà 43 repo ngày 22/12/2026: hơn 20 biến thể tên tác giả trong lịch sử, dòng bản quyền mỗi repo một kiểu (`TsuMIND`, `tsudev`, `TsuDev`), nhiều tệp còn
`tsudev.com`. Repo đặt `user.*` riêng âm thầm đè cấu hình chung.

## 2. Quyết định

| Mục | Giá trị |
| --- | --- |
| Tác giả commit (`user.name`) | `TsuMIND` (thay `Tsu MIND`), đặt toàn cục |
| Email commit | giữ noreply của `nguyentrangtinhsu` (ADR-0032) |
| Dòng bản quyền trong `LICENSE`, `NOTICE`, siêu dữ liệu bản cài | `Copyright (c) <năm> Nguyễn Trang Tình Sử (TsuMIND)` |
| Dạng không dấu, khi công cụ chỉ nhận ASCII | `Copyright (c) <năm> Nguyen Trang Tinh Su (TsuMIND)` |
| Trường tác giả (`authors` Cargo, `author` npm, `<Authors>` .csproj) | `Nguyễn Trang Tình Sử (TsuMIND) <email liên hệ>` |
| `Company`, `Publisher` | giữ `TsuMIND` |
| Email liên hệ công khai | `info@tsumind.com` **sau khi** phiếu XD-0089 (`tsumind-infra`) báo nhận được thư; trước đó dùng `contact@tsumind.com` |
| Chân trang website | giữ `© {năm} TsuMIND` (tên thương hiệu) |

1. Repo `MUST NOT` đặt `user.name`/`user.email` riêng. Kiểm: `git config --local --get user.name` rỗng.
2. **`MUST NOT` đổi `Publisher` của gói đã phát hành** ngoài đợt chuyển đổi có kế hoạch: Windows và winget coi là ứng dụng khác.
3. **Mã của người khác giữ nguyên dòng bản quyền gốc.** Repo fork (LocalSend, Filee, TrafficMonitor...) chỉ **thêm** dòng của mình cho phần mình viết, không thay, không xoá.
4. Không đổi loại giấy phép. Không viết lại lịch sử commit cũ.
5. `MUST NOT` công bố `info@` ở bất cứ đâu trước khi địa chỉ nhận được thư (`EMAIL.md` mục 4).

## 3. Repo của UBND

Chủ dự án chốt: các repo `xanuicam/*`, `dieuhanhcongviecxanuicam/*` do một mình chủ dự án xây dựng, dùng cùng dòng bản quyền. Hệ UBND tự quản quy tắc (ADR-0041 mục 2
điểm 9), nên phiên của từng repo áp dụng theo phiếu; cổng kiểm của bộ quy ước không ép.

## 4. Hệ quả

- (+) Một danh tính cho mọi repo; dòng bản quyền nêu tên người, dùng được khi cần chứng minh quyền.
- (-) Tên thật của chủ dự án xuất hiện công khai trong mọi repo, đúng ý chủ dự án.
- (-) Repo con phải mở PR sửa `LICENSE`; PR này thuộc làn C (rà độc lập).

## 5. Phương án đã loại

- **Đổi luôn `Publisher`**: gãy đường nâng cấp của app đã cài.
- **Cổng kiểm chặn merge ngay**: repo fork và repo UBND sẽ báo nhầm; rà bằng phiếu trước, thêm cổng sau khi các repo đã sửa xong.
