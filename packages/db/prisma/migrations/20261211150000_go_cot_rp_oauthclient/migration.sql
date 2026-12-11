-- ECO-e (ADR-0030, 11/12/2026): kênh RP `/api/rp/entitlements/*` đã gỡ cùng TsuMIND Pro (migration 20261211100000_go_pro).
-- Hai cột của OAuthClient chỉ phục vụ kênh đó và không còn mã nào đọc/ghi. KHÔNG đụng RpSubject/DeletedSubject
-- (kênh trạng thái xoá tài khoản, giữ có chủ đích).
ALTER TABLE "OAuthClient" DROP COLUMN "rpPublicJwk";
ALTER TABLE "OAuthClient" DROP COLUMN "statusDelegateFor";
