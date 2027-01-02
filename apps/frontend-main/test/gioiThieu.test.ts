/** `/gioi-thieu` phải có lối vào (chân trang), có trong sitemap, và `/about` chuyển về nó. */
import { readFileSync } from 'fs';
import { join } from 'path';

const read = (...p: string[]) => readFileSync(join(__dirname, '..', ...p), 'utf8');

test.each([
  [
    'chân trang',
    ['..', '..', 'packages', 'ui', 'src', 'components', 'SiteFooter.tsx'],
    "eco('Giới thiệu', '/gioi-thieu')",
  ],
  ['sitemap', ['pages', 'sitemap.xml.ts'], "path: '/gioi-thieu'"],
  [
    'chuyển hướng /about',
    ['next.config.js'],
    "{ source: '/about', destination: '/gioi-thieu', permanent: true }",
  ],
])('%s', (_ten, path, can) => {
  expect(read(...path)).toContain(can);
});

test('đường dẫn hồ sơ cũ chuyển hướng sang tên mới', () => {
  const cfg = readFileSync(join(__dirname, '../next.config.js'), 'utf8');
  expect(cfg).toContain(
    "{ source: '/people/tsudev', destination: '/people/tsumind', permanent: true }" // TMNC-EXCEPTION: đường dẫn cũ đã phát hành
  );
});

// Chủ dự án chốt 02/01/2027: một tên duy nhất TsuMIND, không giới thiệu cá nhân.
test('trang Giới thiệu chỉ dùng tên TsuMIND, không tiểu sử, không thông tin cá nhân', () => {
  const src = read('pages', 'gioi-thieu.tsx');
  expect(src).not.toMatch(/tsudev|b4djl1h|yiaoling|Bảo Di Linh/i); // TMNC-EXCEPTION: test cấm tên cũ
  expect(src).not.toMatch(/tên gọi (đã dùng )?trước|alternateName|Người sáng lập|Nơi hoạt động/i);
  expect(src).not.toMatch(/OPERATOR\.(owner|legalName|address|phone|taxCode)/);
  expect(src).toContain("'@type': 'Organization'");
});
