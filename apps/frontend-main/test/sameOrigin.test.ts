// SEC-04 + SEC-02: BFF từ chối lượt ghi khác nguồn gốc, và mọi route ghi bằng cookie phiên đều gọi cổng đó.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

import { isSameOrigin } from '../lib/sameOrigin';

const APPS = join(__dirname, '..', '..');

test.each([
  [{ 'sec-fetch-site': 'same-origin' }, true],
  [{ 'sec-fetch-site': 'same-site', origin: 'https://tsumind.com', host: 'tsumind.com' }, false],
  [{ 'sec-fetch-site': 'cross-site' }, false],
  [{ 'sec-fetch-site': 'none' }, false],
  [{ origin: 'https://id.tsumind.com', host: 'id.tsumind.com' }, true],
  [{ origin: 'https://evil.tsumind.com', host: 'id.tsumind.com' }, false],
  [{ origin: 'null', host: 'id.tsumind.com' }, false],
  [{ host: 'id.tsumind.com' }, false],
])('%j -> %s', (headers, expected) => {
  expect(isSameOrigin(headers)).toBe(expected);
});

// Route không cần cổng này, kèm lý do. Thêm route vào đây là một quyết định bảo mật.
const EXEMPT: Record<string, string> = {
  'frontend-main/pages/api/auth/[...nextauth].ts': 'next-auth tự kiểm CSRF token',
  'frontend-main/pages/api/oidc/[...path].ts':
    'giao thức OIDC: client gọi khác nguồn gốc theo thiết kế',
  'frontend-main/pages/api/versions/[...path].ts':
    'pipeline CI gọi bằng header x-versions-token, không cookie',
  'frontend-main/pages/api/oidc-consent.ts': 'kiểm Origin theo danh sách (tsumind.com + id.)',
  'frontend-main/pages/api/git/[kho]/[...duong].ts':
    'giao thức git đọc-chỉ: không đọc cookie, không ghi gì, tiêu đề theo danh sách cho phép',
  'id/pages/api/oidc-consent-legacy.ts': 'kiểm Origin riêng của đường cũ',
  'frontend-main/pages/api/views.ts': 'không dùng cookie phiên, kiểm Sec-Fetch-Site riêng',
  'frontend-main/pages/api/revalidate.ts':
    'Worker console gọi qua service binding, chữ ký HMAC REVALIDATE_SECRET, không cookie',
};

const routes = ['frontend-main', 'id', 'console'].flatMap((app) => {
  const root = join(APPS, app, 'pages', 'api');
  return (readdirSync(root, { recursive: true }) as string[])
    .filter((f) => f.endsWith('.ts'))
    .map((f) => relative(APPS, join(root, f)));
});

test('mọi route nhận phương thức ghi đều gọi isSameOrigin hoặc nằm trong danh sách miễn', () => {
  const thieu = routes.filter((r) => {
    const src = readFileSync(join(APPS, r), 'utf8');
    if (!/['"](POST|PUT|PATCH|DELETE)['"]/.test(src)) return false;
    return !(r in EXEMPT) && !/!isSameOrigin\(req\.headers\)/.test(src);
  });
  expect(thieu).toEqual([]);
});

test('phiên đăng nhập hết hạn sau 14 ngày', () => {
  const src = readFileSync(
    join(APPS, 'frontend-main', 'pages', 'api', 'auth', '[...nextauth].ts'),
    'utf8'
  );
  expect(src).toContain("session: { strategy: 'jwt', maxAge: 14 * 24 * 60 * 60");
});
