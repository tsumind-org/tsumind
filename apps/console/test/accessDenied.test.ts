import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { AccessDenied } from '../components/AccessDenied';

// 17/12/2026: phiên cũ mang tên đã bị chặn (`tsudev`) nhận 401 từ backend, nhưng mọi trang gộp 401 với 403 thành
// "Không có quyền" - chủ sở hữu tưởng mất vai trò trong khi chỉ cần đăng nhập lại.

describe('AccessDenied', () => {
  test('403: nói thiếu quyền, kèm vai trò cần có, KHÔNG có nút đăng nhập', () => {
    const html = renderToStaticMarkup(
      h(AccessDenied, { expired: false, need: 'Trang này dành cho quản trị viên.' })
    );
    expect(html).toContain('Không có quyền');
    expect(html).toContain('Trang này dành cho quản trị viên.');
    expect(html).not.toContain('Đăng nhập lại');
  });

  test('401: nói phiên hết hiệu lực và có nút đăng nhập lại, không nhắc quyền', () => {
    const html = renderToStaticMarkup(h(AccessDenied, { expired: true, need: 'x' }));
    expect(html).toContain('Phiên đăng nhập đã hết hiệu lực');
    expect(html).toContain('Đăng nhập lại');
    expect(html).not.toContain('Không có quyền');
  });
});

describe('không trang console nào gộp 401 với 403 thành "Không có quyền"', () => {
  const root = join(__dirname, '..');
  const files = [
    ...readdirSync(join(root, 'pages'))
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => join(root, 'pages', f)),
    join(root, 'components/admin/AccountsAdmin.tsx'),
  ];

  test('mọi chỗ bắt 401/403 đều chuyển mã trạng thái, không đặt cờ boolean', () => {
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      if (!/status === 401 \|\| (r|res)\.status === 403/.test(src)) continue;
      expect(src).not.toMatch(/setDenied\(true\)/);
      expect(src).not.toMatch(/Không có quyền<\/h1>/); // thẻ tự vẽ: phải dùng AccessDenied
      expect(src).toMatch(/AccessDenied/);
    }
  });
});
