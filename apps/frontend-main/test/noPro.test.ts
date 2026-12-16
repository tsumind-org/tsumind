// Giữ tệp là MODULE (xem searchHeader.test.ts).
export {};

import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

/**
 * ECO-e (ADR-0030 bộ quy ước, 10/12/2026): TsuMIND Pro đã gỡ hẳn - không gói, không quyền lợi, không huy hiệu,
 * không chủ đề Pro, không thanh toán trên website. Chỉ còn trang Đồng hành tĩnh (`/ung-ho`), không đổi lấy gì.
 *
 * Test quét NGUỒN (không chạy app): thứ này hỏng im lặng - một PR "khôi phục" dễ dàng đưa lại một route
 * thanh toán mà không bộ test nào của tính năng đó còn để đỏ. Muốn bán lại ⇒ ADR mới + chủ dự án duyệt.
 */
const ROOT = join(__dirname, '..', '..', '..');

const walk = (dir: string): string[] =>
  existsSync(join(ROOT, dir))
    ? readdirSync(join(ROOT, dir)).flatMap((n) => {
        if (n === 'node_modules' || n === '.next' || n === 'dist' || n === 'build') return [];
        const p = `${dir}/${n}`;
        if (statSync(join(ROOT, p)).isDirectory()) return walk(p);
        return /\.(tsx?|jsx?|mjs|css)$/.test(n) ? [p] : [];
      })
    : [];

const SOURCES = [
  ...walk('apps/frontend-main/pages'),
  ...walk('apps/frontend-main/components'),
  ...walk('apps/frontend-main/lib'),
  ...walk('apps/console/pages'),
  ...walk('apps/console/lib'),
  ...walk('apps/id/pages'),
  ...walk('apps/id/lib'),
  ...walk('packages/ui/src'),
  ...walk('services/auth-service/src'),
  ...walk('infrastructure/canh-site-cron/src'),
];

// Chuỗi chỉ xuất hiện khi Pro/thanh toán mọc lại. Chú thích được phép kể lịch sử nên bỏ chú thích trước khi so.
const CAM =
  /Entitlement|PaymentIntent|ProReminder|playBilling|proActive|proUntil|donorSince|badgeDisplay|payadmin|\/ent\/(me|rp|status|play|reminders)|pro-theme|proTheme|TsuBadge|PRO_THEME|api\/pay\b/;

const stripComments = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('ECO-e - Pro không mọc lại', () => {
  test('có nguồn để quét (bộ duyệt thư mục không trượt)', () => {
    expect(SOURCES.length).toBeGreaterThan(100);
  });

  test.each(SOURCES)('%s không mang định danh Pro/thanh toán', (p) => {
    // Ngoại lệ có chủ đích: auth-service lọc scope `entitlements` còn sót ở bảng OAuthClient (oidc.ts, ghi bằng
    // chú thích - không phải mã).
    expect(stripComments(readFileSync(join(ROOT, p), 'utf8'))).not.toMatch(CAM);
  });

  test.each([
    'apps/frontend-main/pages/pro.tsx',
    'apps/frontend-main/pages/chinh-sach-thanh-toan.tsx',
    'apps/frontend-main/pages/settings/badge.tsx',
    'apps/console/pages/thanh-toan.tsx',
    'services/auth-service/src/entitlements.ts',
    'services/auth-service/src/paymentRoutes.ts',
    'packages/ui/src/lib/proTheme.ts',
  ])('tệp %s không tồn tại', (p) => {
    expect(existsSync(join(ROOT, p))).toBe(false);
  });

  test('/pro và /chinh-sach-thanh-toan chuyển 308 về /ung-ho', () => {
    const cfg = readFileSync(join(ROOT, 'apps/frontend-main/next.config.js'), 'utf8');
    for (const src of ['/pro', '/chinh-sach-thanh-toan'])
      expect(cfg).toContain(`{ source: '${src}', destination: '/ung-ho', permanent: true }`);
  });

  test('schema không còn bảng quyền lợi/thanh toán', () => {
    const s = readFileSync(join(ROOT, 'packages/db/prisma/schema.prisma'), 'utf8');
    expect(s).not.toMatch(/^model (Entitlement|EntitlementEvent|ProReminderSent|PaymentIntent) /m);
  });
});
