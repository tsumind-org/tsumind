import { docCategory } from './docCategories';

/**
 * Cây tài liệu theo chuyên mục cho thanh bên `DocsLayout` (PG-10, TDD v2 mục 7.6) và lưới chuyên mục của `/docs`.
 * Hàm thuần - dựng trong `getStaticProps`, nên trình duyệt không nhận thêm JS và test chạy được không cần dựng TSX.
 */
export type DocLeaf = { slug: string; title: string };
export type DocBranch = { key: string; label: string; items: DocLeaf[] };

type DocLike = { slug: string; title: string; category?: string | null };
type DatedDoc = DocLike & { updatedAt?: string | null };

/** Nhóm theo chuyên mục, chuyên mục theo thứ tự có nghĩa (`docCategory().order`), tài liệu giữ thứ tự API trả. */
export function buildDocTree(docs: readonly DocLike[]): DocBranch[] {
  const byKey = new Map<string, DocBranch & { order: number }>();
  for (const d of docs) {
    const c = docCategory(d.category);
    let b = byKey.get(c.key);
    if (!b) {
      b = { key: c.key, label: c.label, order: c.order, items: [] };
      byKey.set(c.key, b);
    }
    b.items.push({ slug: d.slug, title: d.title });
  }
  return [...byKey.values()]
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, 'vi'))
    .map(({ key, label, items }) => ({ key, label, items }));
}

/** Bài trước/sau trong CÙNG chuyên mục với `slug` (TDD 7.6). */
export function docNeighbours(
  tree: readonly DocBranch[],
  slug: string
): { prev: DocLeaf | null; next: DocLeaf | null } {
  for (const b of tree) {
    const i = b.items.findIndex((d) => d.slug === slug);
    if (i >= 0) return { prev: b.items[i - 1] ?? null, next: b.items[i + 1] ?? null };
  }
  return { prev: null, next: null };
}

/** "Cập nhật gần đây" của `/docs`: mới nhất trước, bỏ tài liệu không có ngày. */
export function recentDocs<T extends DatedDoc>(docs: readonly T[], limit = 5): T[] {
  return docs
    .filter((d) => d.updatedAt && !Number.isNaN(Date.parse(d.updatedAt)))
    .sort((a, b) => Date.parse(b.updatedAt as string) - Date.parse(a.updatedAt as string))
    .slice(0, limit);
}
