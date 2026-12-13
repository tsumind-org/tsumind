-- Phase TEAM (ADR-0008 repo, 12/12/2026): hồ sơ công khai opt-in.
-- profilePublic mặc định FALSE (tắt); profileWebsite là liên kết https do chính chủ khai;
-- OAuthAccount.handle là tên đăng nhập GitHub do OAuth xác minh (không tự khai).
ALTER TABLE "User" ADD COLUMN "profilePublic" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "profileWebsite" TEXT;
ALTER TABLE "OAuthAccount" ADD COLUMN "handle" TEXT;
CREATE INDEX "User_profilePublic_idx" ON "User"("profilePublic");
