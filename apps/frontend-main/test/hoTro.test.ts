import { readFileSync } from 'fs';
import { join } from 'path';

const read = (...p: string[]) => readFileSync(join(__dirname, '..', ...p), 'utf8');

describe('/ho-tro', () => {
  const page = read('pages', 'ho-tro.tsx');

  test('mọi neo sang /install có thật', () => {
    const install = read('pages', 'install.tsx');
    const anchors = [...page.matchAll(/\/install#([a-z-]+)/g)].map((m) => m[1]!);
    expect(anchors.length).toBeGreaterThan(2);
    for (const a of anchors) expect(install).toContain(`id="${a}"`);
  });

  test('chân trang dẫn tới mục liên hệ có thật', () => {
    expect(page).toContain('id="lien-he"');
    expect(read('..', '..', 'packages', 'ui', 'src', 'components', 'SiteFooter.tsx')).toContain(
      "'/ho-tro#lien-he'"
    );
  });

  test('thời hạn phản hồi khớp trang gốc', () => {
    expect(page).toContain('Phản hồi lần đầu trong 7 ngày');
    expect(read('pages', 'security.tsx')).toContain('Phản hồi lần đầu trong 7 ngày');
    expect(page).toContain('02 ngày làm việc');
    expect(read('pages', 'privacy.tsx')).toMatch(/02\s+ngày\s+làm\s+việc/);
  });

  test('có trong sitemap', () => {
    expect(read('pages', 'sitemap.xml.ts')).toContain("path: '/ho-tro'");
  });
});
