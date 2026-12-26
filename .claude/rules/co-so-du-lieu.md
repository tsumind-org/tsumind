---
paths:
  - "packages/db/**"
  - "**/*.prisma"
---

# Cơ sở dữ liệu và migration

- **Migration là BẤT BIẾN.** Sửa file migration đã áp dụng (kể cả comment) làm
  lệch checksum ⇒ `prisma migrate deploy` dừng ⇒ CI đỏ + production không boot.
  Tạo migration mới.
- **Đổi `schema.prisma` ⇒ bắt buộc `npm run db:generate`.** Quên là job "Build
  frontends" của CI đỏ dù không ai đụng frontend - nguyên nhân hay bị chẩn nhầm.
- **Thứ tự phát hành migration: `db:migrate` lên Neon TRƯỚC, merge SAU.** Backend
  có `migrationGate` thoát 1 khi DB thiếu migration ⇒ cả site trống (sự cố 05/11:
  #93 merge mà chưa migrate). Migration có DROP thì `pg_dump` trước nữa - Neon
  chạy Postgres 18, `pg_dump` 16 từ chối: `/usr/lib/postgresql/18/bin/pg_dump`. Production: `./scripts/neon.sh dump|migrate`.
