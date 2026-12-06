/**
 * Cổng giao diện của trạm điều hành (UX3-a = P5 PR 5.1, TDD v2 AD-01/IA-01): mọi trang thuộc một khu trong bảng
 * `lib/areas.ts`, `RoleGate` gắn ở `_app.tsx`, và hàm gác đúng thang vai trò. Cổng quyền thật vẫn ở backend.
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

import { AREAS, areaFor, gateFor } from '../lib/areas';

const APP = join(__dirname, '..');
const walk = (dir: string): string[] =>
  readdirSync(join(APP, dir)).flatMap((n) => {
    const rel = `${dir}/${n}`;
    return statSync(join(APP, rel)).isDirectory() ? walk(rel) : [rel];
  });

describe('areaFor', () => {
  test('khớp theo đoạn, tiền tố dài nhất', () => {
    expect(areaFor('/studio/posts/[slug]/history')?.href).toBe('/studio');
    expect(areaFor('/accounts?tab=x')?.href).toBe('/accounts');
    expect(areaFor('/securityx')).toBeNull();
    expect(areaFor('/')).toBeNull();
  });
});

describe('gateFor', () => {
  test('thang vai trò', () => {
    expect(gateFor('/', undefined)).toBe('ok');
    expect(gateFor('/accounts', undefined)).toBe('unauthenticated');
    expect(gateFor('/accounts', 'ADMIN')).toBe('forbidden');
    expect(gateFor('/accounts', 'OWNER')).toBe('ok');
    expect(gateFor('/content', 'AUTHOR')).toBe('forbidden');
    expect(gateFor('/content', 'ADMIN')).toBe('ok');
    expect(gateFor('/studio/posts', 'MEMBER')).toBe('forbidden');
    expect(gateFor('/studio/posts', 'AUTHOR')).toBe('ok');
    expect(gateFor('/review', 'AUTHOR')).toBe('forbidden');
    expect(gateFor('/review', 'MODERATOR')).toBe('ok');
  });
  test('vai trò lạ ⇒ bị chặn (fail closed)', () => {
    expect(gateFor('/studio', 'SUPERUSER')).toBe('forbidden');
  });
});

describe('mọi trang được gác', () => {
  const pages = walk('pages')
    .filter((f) => /\.tsx$/.test(f) && !/^pages\/(api\/|_app|_document)/.test(f))
    .map((f) =>
      f
        .replace(/^pages/, '')
        .replace(/\.tsx$/, '')
        .replace(/\/index$/, '')
    )
    .map((p) => p || '/');

  test.each(pages)('%s thuộc một khu (hoặc là Tổng quan)', (p) => {
    if (p === '/') return;
    expect(areaFor(p)).not.toBeNull();
  });

  test('mỗi khu trỏ tới một trang có thật', () => {
    for (const a of AREAS) expect(pages.some((p) => areaFor(p)?.href === a.href)).toBe(true);
  });

  test('`_app.tsx` bọc Component bằng RoleGate; SSR trả 401/403 theo cùng hàm gác', () => {
    const app = readFileSync(join(APP, 'pages/_app.tsx'), 'utf8');
    expect(app).toMatch(/<RoleGate pathname=\{router\.pathname\}>\s*<Component/);
    const ssr = readFileSync(join(APP, 'lib/ssr.ts'), 'utf8');
    expect(ssr).toContain('gateFor(resolvedUrl');
    expect(ssr).toContain('res.statusCode = 403');
  });
});
