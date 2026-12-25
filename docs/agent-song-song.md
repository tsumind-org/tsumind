# Gọi agent và chạy song song

Tách từ `AGENTS.md` (phiếu 20261126-CTX1). Bảng sở hữu và ba giao thức vẫn ở [`AGENTS.md`](../AGENTS.md).

## Gọi agent thế nào

Gõ `/agents` để xem danh sách đã đăng ký. Hai cách gọi, khác nhau ở **chỗ tiêu
tốn context**:

**Cách 1 - giao cho subagent (tiết kiệm context nhất).** Trong phiên đang mở:

```
Dùng subagent backend-api để thêm endpoint GET /api/users/:username/badges
```

Subagent chạy trong **context window riêng**. Việc `grep`, đọc file, chạy test
của nó không đổ vào phiên của bạn - chỉ báo cáo cuối cùng quay về. Một task đọc
20 file mà phiên chính chỉ nhận về vài đoạn kết luận.

Không nêu tên cũng được, Claude tự khớp theo trường `description` của agent. Nêu
tên rõ khi ở vùng giáp ranh (`release-signing` và `backend-api` cùng sửa
content-service, nhưng luật khác hẳn nhau).

**Cách 2 - cả terminal đóng một vai.** Mở terminal mới, câu đầu tiên:

```
Đọc .claude/agents/frontend-web.md và tuân theo suốt phiên này.
Việc: sửa route proxy /api/market để trả kèm pagination.
```

Hợp khi cần **lặp nhiều vòng có trao đổi** trong cùng một vùng - subagent chạy
một mạch rồi trả kết quả, khó chen ngang giữa chừng. Đánh đổi: mọi thứ nó đọc
đều nằm trong context của bạn.

Với chuỗi xuyên vùng, giao cả chuỗi cho **một** phiên và để nó tự điều phối theo
đúng thứ tự ở giao thức 2:

```
Thêm trường `pinnedAt` cho Thread. Theo đúng thứ tự chuỗi xuyên vùng
trong AGENTS.md, gọi lần lượt data-schema → backend-api → frontend-web.
```

## Chạy song song

Quyền sở hữu đường dẫn giải quyết xung đột **sửa file**. Nó không giải quyết ba
thứ dùng chung khác: một working tree, một nhánh git đang checkout, và một dải
cổng local. Ba lựa chọn, xếp theo mức an toàn:

### Tuần tự - mặc định

Một terminal một lúc, xong pha này mới mở pha sau. Không có gì để hỏng. Đủ dùng
cho hầu hết việc, kể cả việc chạm nhiều vùng.

### Song song trên cùng working tree

Được, với **cả ba** điều kiện:

- Các agent thật sự không chạm file của nhau (đối chiếu bảng sở hữu trước).
- Mỗi terminal `git add <file cụ thể>`, không `git add -A`.
- **Chỉ một** terminal chạy `npm run dev:local`. Hai tiến trình cùng giành cổng
  3000/4000-4004, cái thứ hai chết hoặc chiếm cổng của cái thứ nhất.

Không hợp cho việc đổi nhánh: `git checkout` ở terminal này đổi luôn file dưới
chân terminal kia.

### Git worktree - song song thật

Mỗi agent một thư mục, một nhánh, không giẫm chân gì cả:

```bash
git worktree add ../tsumind-backend  -b feat/backend-badges
git worktree add ../tsumind-frontend -b feat/frontend-market
```

Rồi mở `claude` trong từng thư mục. Đánh đổi:

- Mỗi worktree cần `npm install` riêng (và `npm run db:generate` nếu đụng
  Prisma) - `node_modules/` không dùng chung được.
- Dùng chung **một** database local (:5433). Hai worktree cùng chạy migration
  khác nhau sẽ đá nhau - chỉ một worktree được sở hữu DB tại một thời điểm, hoặc
  tách bằng `TSUMIND_PGDATA` + `TSUMIND_PGPORT` riêng.
- Vẫn phải chỉ một worktree chạy `dev:local`, trừ khi đổi cổng.
- Cuối cùng phải merge nhiều nhánh.

Dọn khi xong:

```bash
git worktree remove ../tsumind-backend
git worktree list                        # kiểm còn sót không
```

Đáng dùng khi hai chuỗi việc **dài và độc lập thật sự** (ví dụ `design-system`
làm lại token, `infra-deploy` đổi đường deploy). Việc ngắn thì chi phí
dựng worktree lớn hơn lợi ích - làm tuần tự.
