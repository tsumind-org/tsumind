import { readFileSync } from 'fs';
import { join } from 'path';
import { buildDocTree, docNeighbours, recentDocs } from '../lib/docTree';

// UX3-c4: PG-10 `DocsLayout` 3 cột + `/docs` lưới chuyên mục (TDD v2 mục 7.6, F-07, F-16).
// jest của frontend-main không dựng TSX/`@tsumind/ui` ⇒ phần bố cục canh bằng test quét nguồn.
const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

const DOCS = [
  {
    slug: 'cai-disk',
    title: 'Cài TsuDisk',
    category: 'install',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  { slug: 'gioi-thieu', title: 'Giới thiệu', category: null, updatedAt: '2026-12-10T00:00:00Z' },
  { slug: 'bat-dau', title: 'Bắt đầu', category: 'GUIDE', updatedAt: null },
  {
    slug: 'cai-files',
    title: 'Cài TsuFiles',
    category: 'install',
    updatedAt: '2026-12-12T00:00:00Z',
  },
  { slug: 'la', title: 'Chuyên mục lạ', category: 'zeta', updatedAt: 'không phải ngày' },
];

describe('buildDocTree', () => {
  test('nhóm theo chuyên mục, thứ tự có nghĩa, null ⇒ "Chung" khoá general', () => {
    const t = buildDocTree(DOCS);
    expect(t.map((b) => b.key)).toEqual(['guide', 'install', 'zeta', 'general']);
    expect(t.find((b) => b.key === 'general')?.label).toBe('Chung');
    expect(t.find((b) => b.key === 'install')?.items.map((d) => d.slug)).toEqual([
      'cai-disk',
      'cai-files',
    ]);
  });

  test('lá chỉ mang slug + title (không đẩy thân bài vào props ISR)', () => {
    for (const b of buildDocTree(DOCS))
      for (const d of b.items) expect(Object.keys(d)).toEqual(['slug', 'title']);
  });
});

describe('docNeighbours', () => {
  const t = buildDocTree(DOCS);
  test('trước/sau chỉ trong cùng chuyên mục', () => {
    expect(docNeighbours(t, 'cai-disk')).toEqual({
      prev: null,
      next: { slug: 'cai-files', title: 'Cài TsuFiles' },
    });
    expect(docNeighbours(t, 'bat-dau')).toEqual({ prev: null, next: null });
  });
  test('slug không có trong cây ⇒ không có trước/sau', () => {
    expect(docNeighbours(t, 'khong-co')).toEqual({ prev: null, next: null });
  });
});

describe('recentDocs', () => {
  test('mới nhất trước, bỏ tài liệu không có ngày hợp lệ, có giới hạn', () => {
    expect(recentDocs(DOCS).map((d) => d.slug)).toEqual(['cai-files', 'gioi-thieu', 'cai-disk']);
    expect(recentDocs(DOCS, 1).map((d) => d.slug)).toEqual(['cai-files']);
  });
});

describe('DocsLayout + trang tài liệu (quét nguồn)', () => {
  const layout = src('components/DocsLayout.tsx');
  const page = src('pages/docs/[slug].tsx');
  const index = src('pages/docs/index.tsx');

  test('ba cột từ xl, cây gập vào Drawer dưới lg, thân bài theo --measure', () => {
    expect(layout).toContain('xl:grid-cols-[14rem_minmax(0,1fr)_15rem]');
    expect(layout).toMatch(/<Drawer[\s\S]{0,80}id="docs-tree"/);
    expect(layout).toContain('lg:hidden');
    expect(layout).toContain('aria-controls="docs-tree"');
    expect(layout).toContain('className="measure');
  });

  test('/docs/[slug] dùng DocsLayout, cây dựng ở server, giữ URL phẳng', () => {
    expect(page).toContain('<DocsLayout');
    expect(page).toContain('buildDocTree(rList.data');
    expect(page).toContain('docNeighbours(tree');
    expect(page).not.toContain('siblings');
  });

  test('/docs: lưới chuyên mục nhiều cột + "Cập nhật gần đây" + tìm lọc tài liệu', () => {
    expect(index).toContain('md:grid-cols-2');
    expect(index).toContain('Cập nhật gần đây');
    expect(index).toContain('href="/search?type=doc"');
    // Neo chuyên mục phải khớp breadcrumb `/docs#cm-<key>` của trang tài liệu.
    expect(index).toContain('id={`cm-${g.key}`}');
    expect(page).toContain('/docs#cm-${cat.key}');
  });
});
