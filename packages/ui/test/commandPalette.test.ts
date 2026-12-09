import { readFileSync } from 'fs';
import { join } from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/**
 * UX3-a 5.2b (TDD v2 mục 6.3 + 6.6, UI-03/04/06, PF-02): bảng lệnh Ctrl+K, combobox chung, Drawer di động.
 * Môi trường `node` (không DOM) ⇒ vẽ tĩnh + quét nguồn; hành vi bàn phím/focus canh bằng `e2e/tests/layout-390.spec.js`.
 */
jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
  signOut: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { CommandPalette } = require('../src/components/CommandPalette');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SiteHeader } = require('../src/components/SiteHeader');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { foldVi } = require('../src/lib/foldVi');

const src = (p: string) => readFileSync(join(__dirname, '..', 'src', p), 'utf8');
const palette = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    React.createElement(CommandPalette, {
      open: true,
      onClose: () => {},
      base: '',
      signedIn: false,
      canAuthor: false,
      canConsole: false,
      onLogout: () => {},
      ...props,
    })
  );

describe('foldVi - gõ không dấu vẫn khớp', () => {
  it('bỏ dấu, đ → d, chữ thường', () => {
    expect(foldVi('Đăng Nhập Tệp & Dữ liệu')).toBe('dang nhap tep & du lieu');
    expect(foldVi('TsuFiles')).toBe('tsufiles');
  });
});

describe('CommandPalette', () => {
  it('là hộp thoại modal có tên, combobox trỏ đúng listbox có tên, chọn sẵn mục đầu', () => {
    const html = palette();
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-label="Bảng lệnh"');
    expect(html).toMatch(/role="combobox"[^>]*aria-controls="tsu-cmdk-list"/);
    expect(html).toMatch(/aria-activedescendant="tsu-cmdk-list-0"/);
    expect(html).toMatch(/id="tsu-cmdk-list" role="listbox" aria-label="Kết quả bảng lệnh"/);
  });

  it('option KHÔNG chứa liên kết lồng (F-P1-07), có nhóm Ứng dụng + Lệnh nhanh', () => {
    const html = palette();
    expect(html).not.toMatch(/<a\s/);
    expect(html).toContain('Ứng dụng');
    expect(html).toContain('Lệnh nhanh');
    expect(html.match(/role="option"/g)?.length).toBeGreaterThan(3);
  });

  it('lệnh nhanh theo vai trò: khách thấy Đăng nhập; AUTHOR thấy Studio; MODERATOR thấy Quản trị', () => {
    const guest = palette();
    expect(guest).toContain('Đăng nhập');
    expect(guest).not.toContain('Studio');
    expect(guest).not.toContain('Quản trị');
    const mod = palette({ signedIn: true, canAuthor: true, canConsole: true });
    expect(mod).toContain('Mở Studio');
    expect(mod).toContain('Quản trị');
    expect(mod).toContain('Đăng xuất');
    expect(mod).not.toContain('Đăng nhập');
  });

  it('đóng thì không vẽ gì', () => {
    expect(palette({ open: false })).toBe('');
  });

  it('chỉ gọi /api/search khi cùng origin (CSP connect-src self ở cổng id./console.)', () => {
    const s = src('components/CommandPalette.tsx');
    expect(s).toMatch(/const searchApi = base === ''/);
    expect(s).toMatch(/if \(!open \|\| !searchApi/);
    expect(s).toContain('AbortController');
  });
});

describe('nạp lười (PF-02 - JS tải ban đầu không tăng)', () => {
  it('SiteHeader chỉ nạp CommandPalette qua import() động, không import tĩnh', () => {
    const s = src('components/SiteHeader.tsx');
    expect(s).toMatch(/lazy\(\(\) =>\s*import\('\.\/CommandPalette'\)/);
    expect(s).not.toMatch(/^import[^;]*from '\.\/CommandPalette'/m);
  });

  it('barrel src/index.tsx KHÔNG xuất CommandPalette', () => {
    expect(src('index.tsx')).not.toMatch(/export[^;]*CommandPalette[^;]*from/);
  });
});

describe('SiteHeader 5.2b', () => {
  const html = renderToStaticMarkup(React.createElement(SiteHeader, {}));

  it('bỏ ô gõ thẳng chỉ-xl; nút tìm là liên kết thật tới /search (chạy khi chưa có JS)', () => {
    expect(html).not.toContain('xl:flex');
    expect(html).not.toContain('role="search"');
    expect(html).toMatch(/href="\/search"[^>]*aria-keyshortcuts="Control\+K Meta\+K \/"/);
  });

  it('nút Menu di động có aria-expanded + aria-controls; Drawer đóng thì không vẽ', () => {
    expect(html).toMatch(/aria-expanded="false" aria-controls="tsu-mobile-nav"/);
    expect(html).not.toContain('id="tsu-mobile-nav"');
  });

  it('phím tắt không bắt khi đang gõ (ô nhập, trình soạn)', () => {
    const s = src('components/SiteHeader.tsx');
    expect(s).toContain('isContentEditable');
    expect(s).toMatch(/e\.key === '\/' && !e\.ctrlKey && !e\.metaKey && !isTyping\(e\.target\)/);
  });
});

describe('Drawer + useFocusTrap', () => {
  it('Drawer là dialog modal có aria-labelledby', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Drawer } = require('../src/components/Drawer');
    const html = renderToStaticMarkup(
      React.createElement(Drawer, { open: true, onClose: () => {}, id: 'd', title: 'Menu' }, 'x')
    );
    expect(html).toMatch(/role="dialog" aria-modal="true" aria-labelledby="d-title"/);
    expect(html).toContain('id="d-title"');
  });

  it('bẫy focus: Tab xoay vòng, Esc đóng, khoá cuộn có bù thanh cuộn, trả focus khi đóng', () => {
    const s = src('lib/useFocusTrap.ts');
    expect(s).toContain("e.key === 'Escape'");
    expect(s).toContain("e.key !== 'Tab'");
    expect(s).toContain("root.style.overflow = 'hidden'");
    expect(s).toContain('paddingRight');
    expect(s).toContain('prev?.focus()');
  });
});
