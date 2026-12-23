// Blog, Tài liệu và trang tìm bài đã gỡ 24/12/2026 (chủ dự án); phần còn giá trị gộp vào /install. Ứng dụng đã cài và
// website sản phẩm vẫn trỏ tới địa chỉ cũ, nên chuyển hướng phải sống lâu dài.
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const APP = join(__dirname, '..');
const UI = join(APP, '..', '..', 'packages', 'ui', 'src');
const read = (p: string) => readFileSync(join(APP, p), 'utf8');

type Rule = { source: string; destination: string; permanent?: boolean };
let rules: Rule[] = [];
beforeAll(async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  rules = await require('../next.config.js').redirects();
});

test('trang, API tìm kiếm và component cũ không còn', () => {
  for (const p of ['pages/blog', 'pages/docs', 'pages/search.tsx', 'pages/api/search.ts']) {
    expect({ p, con: existsSync(join(APP, p)) }).toEqual({ p, con: false });
  }
});

test('địa chỉ cũ chuyển hướng vĩnh viễn, luật cụ thể đứng trước luật chung', () => {
  const at = (s: string) => rules.findIndex((r) => r.source === s);
  const to = (s: string) => rules[at(s)];
  expect(to('/docs/:path*')).toMatchObject({ destination: '/install', permanent: true });
  expect(to('/blog/:path*')).toMatchObject({ destination: '/', permanent: true });
  expect(to('/search')).toMatchObject({ destination: '/apps', permanent: true });
  const cuThe = rules.filter((r) => r.source.startsWith('/docs/') && r.source !== '/docs/:path*');
  expect(cuThe.map((r) => r.destination).sort()).toEqual([
    '/gioi-thieu',
    '/install#tu-kiem',
    '/install#windows-canh-bao',
  ]);
  for (const r of cuThe) expect(at(r.source)).toBeLessThan(at('/docs/:path*'));
});

test('mọi neo #... trỏ tới /install đều có thật trên trang', () => {
  const install = read('pages/install.tsx');
  const neo = new Set<string>();
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) {
        for (const m of readFileSync(p, 'utf8').matchAll(/["'`]\/install#([a-z0-9-]+)/g))
          neo.add(m[1]!);
      }
    }
  };
  for (const d of ['pages', 'components', 'lib']) walk(join(APP, d));
  for (const r of rules) {
    const id = r.destination.split('/install#')[1];
    if (id) neo.add(id);
  }
  // Mục lục trong trang khai bằng cặp ['id', 'nhãn'].
  for (const m of install.matchAll(/^ {2}\['([a-z0-9-]+)', '/gm)) neo.add(m[1]!);
  expect(neo.size).toBeGreaterThanOrEqual(6);
  for (const id of neo)
    expect({ id, co: install.includes(`id="${id}"`) }).toEqual({ id, co: true });
});

test('không còn liên kết nội bộ nào tới /blog, /docs, /search', () => {
  const sai: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) {
        const src = readFileSync(p, 'utf8');
        if (
          /(?:href=|action=|path: |to\(|href: |', )\{?["'`]\/(?:blog|docs|search)(?=["'`/?#])/.test(
            src
          )
        )
          sai.push(p);
      }
    }
  };
  for (const d of ['pages', 'components', 'lib']) walk(join(APP, d));
  walk(UI);
  expect(sai).toEqual([]);
});

test('nút tìm ở header là liên kết thật (chạy khi chưa có JS), có JS thì mở bảng lệnh', () => {
  const header = readFileSync(join(UI, 'components', 'SiteHeader.tsx'), 'utf8');
  expect(header).toMatch(/href=\{to\('\/apps'\)\}\s*onClick=\{openPalette\}/);
  expect(header).toMatch(
    /const openPalette[\s\S]*?e\.preventDefault\(\);[\s\S]*?setPalette\(true\)/
  );
  expect(header).not.toMatch(/placeholder="Tìm kiếm/);
});

test('/feed.xml là feed bản phát hành; tham số lạ ⇒ 404', () => {
  const feed = read('pages/feed.xml.ts');
  expect(feed).toMatch(/query\.category !== undefined\) return \{ notFound: true \}/);
  expect(feed).toMatch(/return releaseFeed\(res\)/);
});
