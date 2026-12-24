-- 1. UserConsent: bằng chứng đồng ý Điều khoản và Chính sách quyền riêng tư.
-- 2. TrustAuditLog: cho phép xoá dòng quá 24 tháng (trước đây chặn mọi DELETE).
--
-- Không DROP, không sửa dữ liệu có sẵn. Phát hành: `db:migrate` lên Neon TRƯỚC khi merge.

-- CreateTable
CREATE TABLE "UserConsent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "termsVersion" TEXT NOT NULL,
    "privacyVersion" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserConsent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserConsent_userId_termsVersion_privacyVersion_key" ON "UserConsent"("userId", "termsVersion", "privacyVersion");

-- AddForeignKey
ALTER TABLE "UserConsent" ADD CONSTRAINT "UserConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Bằng chứng sửa được thì không còn là bằng chứng.
CREATE FUNCTION tsudev_user_consent_no_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'UserConsent là bằng chứng: UPDATE bị chặn ở cấp database.'
    USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_consent_no_update
  BEFORE UPDATE ON "UserConsent"
  FOR EACH ROW EXECUTE FUNCTION tsudev_user_consent_no_update();

-- Thay thân hàm của migration 20261106120000; hai trigger đang trỏ tới nó giữ nguyên. Khác bản cũ đúng một nhánh:
-- TrustAuditLog quá 730 ngày. Dọn theo thời gian luôn cắt trọn ĐẦU chuỗi băm nên phần còn lại vẫn kiểm được. Nới 1 giờ
-- cho lệch đồng hồ giữa app và DB, như SecurityEvent.
CREATE OR REPLACE FUNCTION tsudev_audit_append_only() RETURNS trigger AS $$
BEGIN
  IF current_setting('tsudev.allow_audit_purge', true) = 'on' THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'SecurityEvent' AND TG_OP = 'DELETE' THEN
    IF pg_trigger_depth() > 1 THEN
      RETURN OLD;
    END IF;
    IF OLD."createdAt" < (now() AT TIME ZONE 'UTC') - interval '90 days' + interval '1 hour' THEN
      RETURN OLD;
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'TrustAuditLog' AND TG_OP = 'DELETE' THEN
    IF OLD."createdAt" < (now() AT TIME ZONE 'UTC') - interval '730 days' + interval '1 hour' THEN
      RETURN OLD;
    END IF;
  END IF;

  RAISE EXCEPTION
    'Nhật ký % là CHỈ-THÊM: % bị chặn ở cấp database.', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'insufficient_privilege',
          HINT = 'Xem docs/security-plan.md §3.3 mục 5 (G8).';
END;
$$ LANGUAGE plpgsql;
