/**
 * Console suy ra trang công khai cần dựng lại sau lượt ghi (NEON-HM). Đường dựng lại phải khớp danh sách trắng
 * của Worker `tsumind` (apps/frontend-main/lib/revalidate.ts) - lệch là endpoint trả 400 và không gì đỏ lên.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

import { pathsForWrite, revalidateRequest } from '../lib/revalidate';
import {
  REVALIDATE_HEADER,
  parsePaths,
  verifyRevalidate,
} from '../../frontend-main/lib/revalidate';

const w = (method: string, path: string, extra: Record<string, unknown> = {}) =>
  pathsForWrite({ method, parts: path.split('/'), ...extra });

describe('pathsForWrite', () => {
  test('GET và tự lưu nháp ⇒ không dựng gì', () => {
    expect(w('GET', 'author/posts')).toEqual([]);
    expect(w('POST', 'author/posts/a/autosave', { data: { slug: 'a' } })).toEqual([]);
  });

  test('sửa bài đổi slug ⇒ trang chủ, /blog, slug CŨ và MỚI', () => {
    expect(w('PATCH', 'author/posts/cu', { data: { slug: 'moi' } })).toEqual([
      '/',
      '/blog',
      '/blog/cu',
      '/blog/moi',
    ]);
  });

  test('tạo bài, chuyển trạng thái, khôi phục bản lịch sử', () => {
    expect(w('POST', 'author/posts', { data: { slug: 'a' } })).toEqual(['/', '/blog', '/blog/a']);
    expect(w('POST', 'author/posts/a/transition', { data: { slug: 'a' } })).toContain('/blog/a');
    expect(w('POST', 'author/posts/a/revisions/r1/restore', { data: { slug: 'a' } })).toContain(
      '/blog/a'
    );
  });

  test('người kiểm duyệt thao tác theo ID ⇒ chỉ slug trong phản hồi, không coi ID là slug', () => {
    expect(w('POST', 'admin/posts/clx123abc/transition', { data: { slug: 'a' } })).toEqual([
      '/',
      '/blog',
      '/blog/a',
    ]);
  });

  test('tài liệu', () => {
    expect(w('DELETE', 'author/docs/cai-dat', { data: { ok: true } })).toEqual([
      '/docs',
      '/docs/cai-dat',
    ]);
  });

  test('chuyên mục', () => {
    expect(w('PATCH', 'admin/categories/c1', { data: { slug: 'tin-tuc' } })).toEqual([
      '/blog',
      '/blog/chuyen-muc/tin-tuc',
    ]);
  });

  test('ẩn hàng loạt: chỉ slug thật sự đổi, có trần', () => {
    expect(
      w('POST', 'admin/content/bulk', { body: { kind: 'doc' }, data: { changed: ['a', 'b'] } })
    ).toEqual(['/docs', '/docs/a', '/docs/b']);
    expect(
      w('POST', 'admin/content/bulk', { body: { kind: 'post' }, data: { changed: [] } })
    ).toEqual([]);
    const many = Array.from({ length: 50 }, (_, i) => `b${i}`);
    const out = w('POST', 'admin/content/bulk', {
      body: { kind: 'post' },
      data: { changed: many },
    });
    expect(out.slice(0, 2)).toEqual(['/', '/blog']);
    expect(parsePaths(out)).not.toBeNull();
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
    expect(w('POST', 'author/posts', { data: { slug: '../../api/x' } })).toEqual(['/', '/blog']);
  });
});

test('revalidateRequest ký đúng hợp đồng của Worker tsumind', async () => {
  const secret = 'test-revalidate-secret-not-real-0123456789';
  const req = revalidateRequest(['/', '/blog/a'], secret, 'https://tsumind.com/');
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
