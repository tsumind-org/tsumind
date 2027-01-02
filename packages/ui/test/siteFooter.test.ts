import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// UI-07 (UX3-b 5.6): thứ bậc tiêu đề chân trang và các cột liên kết.
jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SiteFooter } = require('../src/components/SiteFooter');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ECO_CATEGORY_LABEL } = require('../src/lib/ecosystem');

const MAIN = 'https://tsumind.com';
const render = (navBase?: string) =>
  renderToStaticMarkup(React.createElement(SiteFooter, { navBase }));

describe('SiteFooter', () => {
  test('một h2 ẩn rồi tới các h3, không nhảy bậc', () => {
    const html = render();
    const levels = Array.from(html.matchAll(/<h([1-6])[\s>]/g), (m) => Number(m[1]));
    expect(levels[0]).toBe(2);
    expect(levels.slice(1).every((l) => l === 3)).toBe(true);
    expect(html).toContain('<h2 class="sr-only">Liên kết chân trang</h2>');
  });

  test('có lối tới danh sách ứng dụng, từng danh mục, trò chơi, hỗ trợ; không liệt kê từng ứng dụng', () => {
    const html = render();
    for (const h of ['/apps', '/apps#tro-choi', '/install', '/changelog', '/ho-tro', '/hop-tac'])
      expect(html).toContain(`href="${h}"`);
    for (const c of Object.keys(ECO_CATEGORY_LABEL))
      expect(html).toContain(`href="/apps?nhom=${c}"`);
    expect(html).not.toContain('<img src="/eco/');
  });

  test('khối chủ sở hữu có nhãn từng mục; điện thoại và email bấm được', () => {
    const html = render();
    for (const l of ['Chủ sở hữu:', 'Mã số thuế:', 'Địa chỉ:', 'Điện thoại:', 'Email:'])
      expect(html).toContain(l);
    expect(html).toContain('href="tel:0329577500"');
    expect(html).toContain('href="mailto:contact@tsumind.com"');
  });

  test('origin khác (cổng id.): liên kết nội bộ tuyệt đối', () => {
    const html = render(MAIN);
    expect(html).toContain(`href="${MAIN}/apps"`);
    expect(html).not.toContain('href="/');
  });
});
