import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { AccessDenied, SIGN_OUT_HREF } from '../components/AccessDenied';

// 17/12/2026: phiên cũ mang tên đã bị chặn (`tsudev`) nhận 401 từ backend, nhưng mọi trang gộp 401 với 403 thành
// "Không có quyền" - chủ sở hữu tưởng mất vai trò trong khi chỉ cần đăng nhập lại.

describe('AccessDenied', () => {
  test('403: nói thiếu quyền, kèm vai trò cần có, KHÔNG có nút đăng nhập', () => {
    const html = renderToStaticMarkup(
      h(AccessDenied, { expired: false, need: 'Trang này dành cho quản trị viên.' })
    );
    expect(html).toContain('Không có quyền');
    expect(html).toContain('Trang này dành cho quản trị viên.');
    expect(html).not.toContain('đăng nhập lại');
    expect(html).not.toContain('<a ');
  });

  test('401: nói phiên hết hiệu lực, nút đi qua trang đăng xuất của id., không nhắc quyền', () => {
    const html = renderToStaticMarkup(h(AccessDenied, { expired: true, need: 'x' }));
    expect(html).toContain('Phiên đăng nhập đã hết hiệu lực');
    expect(html).not.toContain('Không có quyền');
    // Thẳng tới /login thì id. thấy cookie cũ và chuyển ngay về console: lại 401.
    expect(SIGN_OUT_HREF).toContain('/signout?callbackUrl=');
    expect(html).toContain('href="' + SIGN_OUT_HREF.replace(/&/g, '&amp;') + '"');
    expect(html).not.toContain('/login');
  });
});

const root = join(__dirname, '..');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === 'node_modules' || f === '.next' ? [] : walk(p);
    return p.endsWith('.tsx') ? [p] : [];
  });
const files = [...walk(join(root, 'pages')), ...walk(join(root, 'components'))].filter(
  (f) => !f.endsWith('AccessDenied.tsx')
);

describe('không trang console nào gộp 401 với 403 thành "Không có quyền"', () => {
  const guarded = files
    .map((f) => ({ f, src: readFileSync(f, 'utf8') }))
    .filter(({ src }) => /status === 401 \|\| (r|res)\.status === 403/.test(src));

  test('canh được đủ sáu chỗ đã sửa (không lọt vì quét thiếu thư mục)', () => {
    expect(guarded.map(({ f }) => f.slice(root.length + 1)).sort()).toEqual([
      'components/admin/AccountsAdmin.tsx',
      'pages/content.tsx',
      'pages/moderation.tsx',
      'pages/release-security.tsx',
      'pages/review.tsx',
      'pages/security.tsx',
    ]);
  });

  test('chuyển mã trạng thái, dùng AccessDenied, ánh xạ ĐÚNG 401 sang "hết hiệu lực"', () => {
    for (const { src } of guarded) {
      expect(src).not.toMatch(/setDenied\(true\)/);
      expect(src).not.toMatch(/Không có quyền<\/h1>/); // thẻ tự vẽ: phải dùng AccessDenied
      expect(src).toMatch(/<AccessDenied/);
      expect(src).toMatch(/expired=\{(denied === 401|access === 'expired')\}/);
      if (/setAccess\(/.test(src)) expect(src).toMatch(/401 \? 'expired' : 'denied'/);
      else expect(src).toMatch(/setDenied\((r|res)\.status\)/);
      // Cần 2FA phải được xử lý TRƯỚC nhánh 401/403, không thì bước 2FA bị nuốt thành "hết hiệu lực".
      expect(src.indexOf('isMfaRequired(')).toBeGreaterThan(-1);
      expect(src.indexOf('isMfaRequired(')).toBeLessThan(src.search(/status === 401 \|\|/));
    }
  });

  test('chỗ chỉ bắt 403 (studio, tác giả) chưa đụng 401: thêm 401 vào đó thì phải dùng AccessDenied', () => {
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      if (guarded.some((g) => g.f === f)) continue;
      if (/status === 401/.test(src)) expect(src).toMatch(/AccessDenied/);
    }
  });
});
