import { readFileSync } from 'fs';
import { join } from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/**
 * UX3-a 5.2a (TDD v2 mục 6.2 + 6.4, UI-01/02/05): mega-menu "Hệ sinh thái" + menu tài khoản.
 *
 * Gói này chạy jest ở môi trường `node` (không DOM) ⇒ vẽ bằng `renderToStaticMarkup` và GIẢ `useDisclosure` để vẽ
 * được trạng thái MỞ. Hành vi đóng/mở (Esc, bấm ngoài, focus rời) canh bằng quét nguồn của hook.
 */
let sessionState: { data: unknown; status: string } = { data: null, status: 'unauthenticated' };
jest.mock('next-auth/react', () => ({
  useSession: () => sessionState,
  signOut: jest.fn(),
}));

let forceOpen = false;
jest.mock('../src/lib/useDisclosure', () => {
  const actual = jest.requireActual('../src/lib/useDisclosure');
  return {
    useDisclosure: () => {
      const d = actual.useDisclosure();
      return forceOpen ? { ...d, open: true } : d;
    },
  };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SiteHeader } = require('../src/components/SiteHeader');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { EcosystemMenu } = require('../src/components/EcosystemMenu');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ECOSYSTEM_APPS, ECO_GAMES, GAMES_HUB_URL } = require('../src/lib/ecosystem');

const MAIN = 'https://tsumind.com';
const render = (el: React.ReactElement) => renderToStaticMarkup(el);
const hrefs = (html: string) => [...html.matchAll(/\shref="([^"]*)"/g)].map((m) => m[1] ?? '');
// React thoát `&` trong HTML; so tên sản phẩm sau khi giải lại.
const text = (html: string) => html.replace(/&amp;/g, '&');

afterEach(() => {
  forceOpen = false;
  sessionState = { data: null, status: 'unauthenticated' };
});

describe('header: NAV + nút Hệ sinh thái (UI-01)', () => {
  test('không còn mục "Trang chủ"; nút Hệ sinh thái là disclosure đóng sẵn', () => {
    const html = render(React.createElement(SiteHeader, {}));
    expect(html).not.toContain('>Trang chủ<');
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="tsu-eco-menu"/);
    expect(html).toContain('Hệ sinh thái');
    // Đóng ⇒ không vẽ khối, không tải logo nào ở lần vẽ đầu.
    expect(html).not.toContain('id="tsu-eco-menu"');
    expect(html).not.toContain('/eco/');
  });
});

describe('mega-menu khi mở (UI-02)', () => {
  beforeEach(() => {
    forceOpen = true;
  });

  test('liệt kê MỌI app + trò chơi theo tên sản phẩm, có lối "Cài bằng một lệnh"', () => {
    const html = text(render(React.createElement(EcosystemMenu, { base: '' })));
    expect(html).toContain('id="tsu-eco-menu"');
    for (const a of ECOSYSTEM_APPS) expect(html).toContain(a.name);
    for (const g of ECO_GAMES) expect(html).toContain(g.name);
    expect(html).toContain('href="/install"');
  });

  test('bấm chuột lúc đang hover luôn MỞ, không đảo thành đóng khi hover chưa kịp vẽ lại', () => {
    const src = readFileSync(
      join(__dirname, '..', 'src', 'components', 'EcosystemMenu.tsx'),
      'utf8'
    );
    expect(src).toContain('if (e.detail > 0 && hovering.current) return setOpen(true);');
  });

  test('có lối vào danh mục trò chơi chung, cả mega-menu lẫn menu điện thoại', () => {
    expect(hrefs(render(React.createElement(EcosystemMenu, { base: '' })))).toContain(
      GAMES_HUB_URL
    );
    const header = readFileSync(
      join(__dirname, '..', 'src', 'components', 'SiteHeader.tsx'),
      'utf8'
    );
    expect(header).toContain('href={GAMES_HUB_URL}');
  });

  test('không có thẻ tiêu đề (header đứng trước h1 của trang - axe heading-order)', () => {
    const html = render(React.createElement(EcosystemMenu, { base: '' }));
    expect(html).not.toMatch(/<h[1-6][\s>]/);
    // Mỗi danh sách có tên.
    const lists = html.match(/<ul[^>]*>/g) ?? [];
    expect(lists.length).toBeGreaterThan(1);
    for (const ul of lists) expect(ul).toContain('aria-labelledby=');
  });

  test('mọi origin (kể cả id./console.) vẽ logo thật bằng đường tương đối /eco/ (CSP img-src self)', () => {
    expect(render(React.createElement(EcosystemMenu, { base: '' }))).toContain('<img src="/eco/');
    expect(render(React.createElement(EcosystemMenu, { base: MAIN }))).toContain('<img src="/eco/');
  });

  test('origin khác: mọi liên kết là URL tuyệt đối', () => {
    const html = render(React.createElement(EcosystemMenu, { base: MAIN }));
    for (const h of hrefs(html)) expect(h).toMatch(/^https:\/\//);
  });
});

describe('menu tài khoản khi mở (UI-05, TDD 6.4)', () => {
  beforeEach(() => {
    forceOpen = true;
  });
  const as = (role: string) => {
    sessionState = {
      status: 'authenticated',
      data: { user: { name: 'alice', email: 'alice@example.test', role } },
    };
    return render(React.createElement(SiteHeader, {}));
  };

  test('vai trò bằng chữ, KHÔNG lộ email', () => {
    const html = as('AUTHOR');
    expect(html).toContain('@alice · Đăng bài');
    expect(html).not.toContain('alice@example.test');
  });

  test.each([
    ['MEMBER', false],
    ['AUTHOR', false],
    ['MODERATOR', true],
    ['ADMIN', true],
  ])('%s: Quản trị=%s, không còn Studio', (role, consoleLink) => {
    const menu = as(role).split('id="tsu-user-menu"')[1] ?? '';
    expect(menu).not.toBe('');
    expect(menu).not.toContain('Studio');
    expect(menu.includes('Quản trị<')).toBe(consoleLink);
    for (const t of ['Hồ sơ tài khoản', 'Bảo mật', 'Đăng xuất']) expect(menu).toContain(t);
  });
});

describe('useDisclosure: bấm-để-mở, đóng bằng Esc/bấm ngoài/focus rời', () => {
  const src = readFileSync(join(__dirname, '..', 'src', 'lib', 'useDisclosure.ts'), 'utf8');
  test('Esc đóng và trả focus về nút', () => {
    expect(src).toMatch(
      /e\.key === 'Escape'\) \{\s*setOpen\(false\);\s*btn\.current\?\.focus\(\);/
    );
  });
  test('bấm ngoài + focus rời đều đóng; menu tài khoản không mở bằng hover', () => {
    expect(src).toContain("addEventListener('mousedown'");
    expect(src).toContain('e.relatedTarget');
    const header = readFileSync(
      join(__dirname, '..', 'src', 'components', 'SiteHeader.tsx'),
      'utf8'
    );
    expect(header).not.toMatch(/onMouse(Enter|Over)|onPointer(Enter|Over)/);
  });
  // Chủ dự án 15/12/2026: "Hệ sinh thái" mở khi CHUỘT đưa vào, đóng khi rời cả chữ lẫn bảng.
  test('Hệ sinh thái: hover CHUỘT mở, rời thì đóng có trễ; cảm ứng vẫn bấm-để-mở', () => {
    const eco = readFileSync(
      join(__dirname, '..', 'src', 'components', 'EcosystemMenu.tsx'),
      'utf8'
    );
    expect(eco).toMatch(/onPointerEnter=\{onPointerEnter\} onPointerLeave=\{onPointerLeave\}/);
    // Hai trình xử lý đều lọc `pointerType` - hover giả trên màn hình cảm ứng không mở/đóng nhầm.
    expect(eco.match(/e\.pointerType !== 'mouse'\) return;/g)).toHaveLength(2);
    expect(eco).toMatch(/setTimeout\(close, HOVER_CLOSE_MS\)/);
    // Bảng là con DOM của khối nhận pointerleave ⇒ rời chữ sang bảng không đóng.
    expect(eco.indexOf('onPointerLeave=')).toBeLessThan(eco.indexOf('id="tsu-eco-menu"'));
    expect(eco).not.toMatch(/onMouse(Enter|Over)/);
  });
});

describe('icon dùng chung PC + di động (Phase UX3-ic)', () => {
  const read = (f: string) => readFileSync(join(__dirname, '..', 'src', 'components', f), 'utf8');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { EcoMark } = require('../src/components/EcoMark');
  const items = ECOSYSTEM_APPS.concat(ECO_GAMES);

  test('EcosystemMenu và MobileEcosystem cùng dùng EcoMark, không tự vẽ <img> riêng', () => {
    const menu = read('EcosystemMenu.tsx');
    const header = read('SiteHeader.tsx');
    expect(menu).toContain("import { EcoMark } from './EcoMark'");
    expect(header).toContain("import { EcoMark } from './EcoMark'");
    const mobile = header.slice(header.indexOf('const MobileEcosystem'));
    expect(mobile).toMatch(/<EcoMark item=\{a\}/);
    expect(mobile).toMatch(/<EcoMark item=\{g\}/);
    for (const src of [menu, header]) expect(src).not.toContain('<img');
  });

  test('hàng di động cao >= 44px (min-h-11)', () => {
    expect(read('SiteHeader.tsx')).toMatch(/MOBILE_ECO_ROW =\s*'flex min-h-11 /);
  });

  // 15/12/2026: chân trang cổng `id.` vẽ ô glyph thay logo vì EcoMark xét origin - nay chỉ xét có logo hay không.
  test('có logo ⇒ vẽ ĐÚNG logo (đường tương đối); ô glyph chỉ khi chưa có logo', () => {
    for (const item of items) {
      const html = render(React.createElement(EcoMark, { item, size: 24 }));
      const glyph = /<svg[^>]*><path d="[^"]+"/.test(html);
      const img = html.includes('<img');
      expect(img).toBe(Boolean(item.logo));
      expect(glyph).toBe(!item.logo);
      if (item.logo) {
        expect(item.logo).toMatch(/^\/eco\//);
        expect(html).toContain(`src="${item.logo}"`);
      }
      if (img) {
        for (const a of ['alt=""', 'loading="lazy"', 'decoding="async"', 'width="24"'])
          expect(html).toContain(a);
      }
    }
  });
});
