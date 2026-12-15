import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// UI-07 (UX3-b 5.6): thứ bậc tiêu đề chân trang + hàng biểu tượng hệ sinh thái.
jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SiteFooter } = require('../src/components/SiteFooter');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ECOSYSTEM_APPS } = require('../src/lib/ecosystem');

const MAIN = 'https://tsumind.com';
const render = (navBase?: string) =>
  renderToStaticMarkup(React.createElement(SiteFooter, { navBase }));
const withSite = ECOSYSTEM_APPS.filter((a: { website?: string }) => a.website);

describe('SiteFooter', () => {
  test('một h2 ẩn rồi tới các h3, không nhảy bậc', () => {
    const html = render();
    const levels = Array.from(html.matchAll(/<h([1-6])[\s>]/g), (m) => Number(m[1]));
    expect(levels[0]).toBe(2);
    expect(levels.slice(1).every((l) => l === 3)).toBe(true);
    expect(html).toContain('<h2 class="sr-only">Liên kết chân trang</h2>');
  });

  test('mỗi sản phẩm có website là một biểu tượng mang tên sản phẩm, mở tab mới', () => {
    const html = render().replace(/&amp;/g, '&');
    for (const a of withSite) {
      expect(html).toContain(`href="${a.website}" target="_blank" rel="noopener noreferrer"`);
      expect(html).toContain(`<span class="sr-only">${a.name} (mở tab mới)</span>`);
    }
    expect(html).toContain('href="/apps#tro-choi"');
    expect(html).toContain('href="/apps"');
  });

  // 15/12/2026: chủ dự án báo hàng Hệ sinh thái ở id. chỉ có ô màu chung chung. Ảnh tương đối `/eco/` là của CHÍNH cổng
  // (copy-shared-assets.js chép sang), không phải ảnh site chính - CSP `img-src 'self'` cho phép.
  test('origin khác (cổng id.): logo thật của từng sản phẩm qua đường tương đối, liên kết nội bộ tuyệt đối', () => {
    const html = render(MAIN);
    const row = html.slice(html.indexOf('tsu-footer-eco'));
    expect(row).toContain('<img src="/eco/');
    expect(row).not.toMatch(/<img src="https?:/);
    expect(html).toContain(`href="${MAIN}/apps"`);
  });
});
