import { readFileSync } from 'fs';
import { join } from 'path';
import {
  isCategorySlug,
  meaningfulUpdate,
  postNeighbours,
  slimCategories,
  usedCategories,
} from '../lib/blogCategories';
import type { Post } from '../lib/types';

// UX3-c c5: PG-08 (chip chuyên mục, `/blog/chuyen-muc/[slug]`, `feed.xml?category=`) + PG-09
// (tiến độ đọc CSS, "Cập nhật lần cuối", trước/sau cùng chuyên mục, "Báo cáo nội dung").
// jest của frontend-main không dựng TSX ⇒ phần trang canh bằng quét nguồn.
const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

const post = (slug: string, publishedAt: string, categoryId: string | null, extra = {}): Post => ({
  id: slug,
  slug,
  title: `Bài ${slug}`,
  createdAt: publishedAt,
  publishedAt,
  categoryId,
  ...extra,
});

const CATS = [
  { id: 'c1', slug: 'bao-mat', name: 'Bảo mật', position: 0 },
  { id: 'c2', slug: 'hieu-nang', name: 'Hiệu năng', position: 1 },
  { id: 'c3', slug: 'Sai Dang', name: 'Slug sai dạng' },
  null,
];

describe('slimCategories', () => {
  test('giữ id/slug/name, bỏ hàng hỏng và slug sai dạng', () => {
    expect(slimCategories(CATS)).toEqual([
      { id: 'c1', slug: 'bao-mat', name: 'Bảo mật' },
      { id: 'c2', slug: 'hieu-nang', name: 'Hiệu năng' },
    ]);
    expect(slimCategories({ data: [] })).toEqual([]);
  });
});

describe('isCategorySlug', () => {
  test.each([
    ['bao-mat', true],
    ['a1', true],
    ['', false],
    ['Bao-mat', false],
    ['a--b', false],
    ['../x', false],
    [['a'], false],
    ['a'.repeat(81), false],
  ])('%p ⇒ %p', (s, ok) => expect(isCategorySlug(s)).toBe(ok));
});

describe('usedCategories', () => {
  test('chỉ chuyên mục có bài, giữ thứ tự backend', () => {
    const cats = slimCategories(CATS);
    const posts = [post('a', '2026-12-01', 'c2'), post('b', '2026-12-02', null)];
    expect(usedCategories(cats, posts).map((c) => c.slug)).toEqual(['hieu-nang']);
  });
});

describe('postNeighbours', () => {
  // Danh sách theo thứ tự backend: bài ghim lên đầu dù cũ.
  const list = [
    post('ghim-cu', '2026-01-01', 'c1'),
    post('moi', '2026-12-10', 'c1'),
    post('khac-cm', '2026-12-05', 'c2'),
    post('giua', '2026-06-01', 'c1'),
    post('khong-cm', '2026-12-01', null),
  ];
  const at = (i: number): Post => {
    const p = list[i];
    if (!p) throw new Error(`thiếu bài ${i}`);
    return p;
  };
  test('trước = cũ hơn, sau = mới hơn, cùng chuyên mục, theo ngày chứ không theo thứ tự danh sách', () => {
    expect(postNeighbours(at(3), list)).toEqual({
      prev: { slug: 'ghim-cu', title: 'Bài ghim-cu' },
      next: { slug: 'moi', title: 'Bài moi' },
    });
    expect(postNeighbours(at(1), list).next).toBeNull();
  });
  test('bài một mình trong chuyên mục ⇒ không có trước/sau', () => {
    expect(postNeighbours(at(2), list)).toEqual({ prev: null, next: null });
    expect(postNeighbours(at(4), list)).toEqual({ prev: null, next: null });
  });
  test('bài không nằm trong danh sách đã nạp vẫn tìm được hàng xóm', () => {
    const p = post('ngoai', '2026-09-01', 'c1');
    expect(postNeighbours(p, list)).toEqual({
      prev: { slug: 'giua', title: 'Bài giua' },
      next: { slug: 'moi', title: 'Bài moi' },
    });
  });
});

describe('meaningfulUpdate', () => {
  test('chỉ khi sửa sau ngày đăng hơn 24 giờ', () => {
    const p = (updatedAt: string | null) => post('x', '2026-12-01T00:00:00Z', null, { updatedAt });
    expect(meaningfulUpdate(p('2026-12-01T23:00:00Z'))).toBeNull();
    expect(meaningfulUpdate(p('2026-12-03T00:00:00Z'))).toBe('2026-12-03T00:00:00Z');
    expect(meaningfulUpdate(p(null))).toBeNull();
    expect(meaningfulUpdate(p('không phải ngày'))).toBeNull();
  });
});

describe('trang (quét nguồn)', () => {
  test('/blog và trang chuyên mục dùng chung BlogList có hàng chip điều hướng', () => {
    expect(src('pages/blog/index.tsx')).toMatch(/<BlogList/);
    expect(src('pages/blog/chuyen-muc/[slug].tsx')).toMatch(/<BlogList/);
    const list = src('components/BlogList.tsx');
    expect(list).toMatch(/aria-label="Chuyên mục blog"/);
    expect(list).toMatch(/aria-current=\{active \? 'page'/);
  });

  test('trang chuyên mục: slug sai dạng 404 trước khi gọi backend; danh sách chuyên mục lỗi ⇒ không 404', () => {
    const s = src('pages/blog/chuyen-muc/[slug].tsx');
    const guard = s.indexOf('if (!isCategorySlug(slug))');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(s.indexOf('api.categories()'));
    expect(s).toMatch(/if \(!rCats\.failed && !category\) return notFoundResult/);
    expect(s).toMatch(/feed\.xml\?category=/);
  });

  test('feed.xml?category=: slug lạ ⇒ 404, không phát feed rỗng; lọc qua backend', () => {
    const s = src('pages/feed.xml.ts');
    expect(s).toMatch(/if \(!isCategorySlug\(rawCat\)\) return \{ notFound: true \}/);
    expect(s).toMatch(/if \(!category\) return \{ notFound: true \}/);
    expect(s).toMatch(/api\.posts\(50, category \? \{ category: category\.slug \} : \{\}\)/);
  });

  test('sitemap khai trang chuyên mục có bài', () => {
    expect(src('pages/sitemap.xml.ts')).toMatch(/usedCategories\(/);
  });

  test('/blog/[slug]: tiến độ đọc CSS, cập nhật lần cuối, trước/sau, báo cáo nội dung', () => {
    const s = src('pages/blog/[slug].tsx');
    expect(s).toMatch(/className="tsu-read-progress" aria-hidden="true"/);
    expect(s).toMatch(/Cập nhật lần cuối/);
    expect(s).toMatch(/rel="prev"/);
    expect(s).toMatch(/rel="next"/);
    expect(s).toMatch(/<ReportButton targetType="POST"/);
    // Đường dự phòng không JavaScript nằm trong chính nút.
    expect(src('components/ReportButton.tsx')).toMatch(/href="\/rules#bao-cao"/);
    // Không JS theo dõi cuộn cho thanh tiến độ.
    expect(s).not.toMatch(/addEventListener\(['"]scroll/);
    const css = src('styles/globals.css');
    expect(css).toMatch(/@supports \(animation-timeline: scroll\(\)\)/);
    // `animation-timeline` phải đứng SAU shorthand `animation` (shorthand đặt lại nó).
    const block = css.slice(css.indexOf('@supports (animation-timeline: scroll())'));
    expect(block.indexOf('animation-timeline: scroll(root block)')).toBeGreaterThan(
      block.indexOf('animation: tsu-read-progress')
    );
  });

  test('/rules có neo #bao-cao mà nút Báo cáo trỏ tới', () => {
    expect(src('pages/rules.tsx')).toMatch(/id: 'bao-cao'/);
  });
});
