/**
 * Console suy ra trang công khai cần dựng lại sau lượt ghi (NEON-HM). Đường dựng lại phải khớp danh sách trắng
 * của Worker `tsumind` (apps/frontend-main/lib/revalidate.ts) - lệch là endpoint trả 400 và không gì đỏ lên.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

import { APP_SLUG, pathsForWrite, revalidateRequest } from '../lib/revalidate';
import { REVALIDATE_HEADER, verifyRevalidate } from '../../frontend-main/lib/revalidate';

const w = (method: string, path: string, extra: Record<string, unknown> = {}) =>
  pathsForWrite({ method, parts: path.split('/'), ...extra });

describe('pathsForWrite', () => {
  test('GET ⇒ không dựng gì', () => {
    expect(w('GET', 'admin/projects/a')).toEqual([]);
  });

  test('bài viết, tài liệu, chuyên mục không còn trang công khai ⇒ không dựng gì', () => {
    for (const [m, p] of [
      ['PATCH', 'author/posts/cu'],
      ['POST', 'admin/posts/clx123abc/transition'],
      ['DELETE', 'author/docs/cai-dat'],
      ['PATCH', 'admin/categories/c1'],
      ['POST', 'admin/content/bulk'],
    ] as const) {
      expect(w(m, p, { data: { slug: 'a', changed: ['a'] } })).toEqual([]);
    }
  });

  test('dự án + bản phát hành', () => {
    expect(w('PATCH', 'admin/projects/tsufiles', { data: { slug: 'tsufiles' } })).toEqual([
      '/',
      '/projects',
      '/changelog',
      '/projects/tsufiles',
      '/apps/tsufiles',
    ]);
    expect(w('POST', 'admin/projects/tsufiles/releases/upload-url')).toEqual([]);
    expect(w('POST', 'admin/projects/tsufiles/releases', { data: { id: 'r1' } })).toContain(
      '/projects/tsufiles'
    );
    expect(w('POST', 'admin/releases/r1/revoke', { projectHint: 'tsufiles' })).toEqual([
      '/',
      '/changelog',
      '/projects/tsufiles',
      '/apps/tsufiles',
    ]);
  });

  test('gợi ý slug dự án sai khuôn ⇒ bỏ qua gợi ý', () => {
    for (const projectHint of ['../admin', 'A', 'x/y', ['a'], undefined]) {
      expect(w('PATCH', 'admin/releases/r1', { projectHint })).toEqual(['/', '/changelog']);
    }
  });

  test('nhánh khác (bản kê phiên bản...) ⇒ không dựng gì', () => {
    expect(w('POST', 'admin/versions/tsufiles/stable')).toEqual([]);
    expect(w('POST', 'admin/releases/r1/history')).toEqual([]);
  });

  test('slug lạ trong phản hồi không lọt thành đường', () => {
    expect(w('POST', 'admin/projects', { data: { slug: '../../api/x' } })).toEqual([
      '/',
      '/projects',
      '/changelog',
    ]);
  });
});

test('revalidateRequest ký đúng hợp đồng của Worker tsumind', async () => {
  const secret = 'test-revalidate-secret-not-real-0123456789';
  const req = revalidateRequest(['/', '/projects/a'], secret, 'https://tsumind.com/');
  expect(req.url).toBe('https://tsumind.com/api/revalidate');
  expect(req.method).toBe('POST');
  const body = (await req.json()) as { paths: string[] };
  expect(verifyRevalidate(secret, req.headers.get(REVALIDATE_HEADER), body.paths)).toBe(true);
});

test('proxy chỉ dựng lại sau lượt GHI THÀNH CÔNG', () => {
  const src = readFileSync(join(__dirname, '..', 'pages/api/content/[...path].ts'), 'utf8');
  expect(src).toMatch(/if \(upstream\.ok && method !== 'GET'\) \{\s*scheduleRevalidate\(/);
});

test('wrangler.jsonc của console có service binding tới Worker tsumind', () => {
  const src = readFileSync(join(__dirname, '..', 'wrangler.jsonc'), 'utf8');
  expect(src).toMatch(/"binding":\s*"TSUMIND_WEB",\s*"service":\s*"tsumind"/);
});

test('dự án có đường dẫn công khai khác slug DB: dựng lại đúng trang /apps, khớp danh bạ', () => {
  const { ECOSYSTEM_APPS } = jest.requireActual('../../../packages/ui/src/lib/ecosystem') as {
    ECOSYSTEM_APPS: { id: string; slug?: string }[];
  };
  const lech = ECOSYSTEM_APPS.filter((a) => a.slug && a.slug !== a.id).map((a) => [a.id, a.slug]);
  expect(APP_SLUG).toEqual(Object.fromEntries(lech));
  const paths = pathsForWrite({ method: 'PUT', parts: ['admin', 'projects', 'trafficmonitor'] });
  expect(paths).toContain('/apps/tramon');
  expect(paths).toContain('/projects/trafficmonitor');
});
