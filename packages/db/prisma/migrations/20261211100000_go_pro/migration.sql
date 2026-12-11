-- ECO-e (ADR-0030 bộ quy ước, 11/12/2026): gỡ hẳn TsuMIND Pro. Chưa có người dùng thật mua Pro hay ủng hộ có
-- quyền lợi (chủ dự án xác nhận 10/12/2026), nên không di trú dữ liệu. Sao lưu `pg_dump` 18 + mã hoá trước khi áp.
-- Chỉ DROP bốn bảng quyền lợi/thanh toán + hai enum đi kèm. KHÔNG đụng AppInstallation, OAuthClient, OidcPayload.
DROP TABLE "ProReminderSent";
DROP TABLE "EntitlementEvent";
DROP TABLE "PaymentIntent";
DROP TABLE "Entitlement";
DROP TYPE "BadgeDisplay";
DROP TYPE "EntitlementSource";
