/**
 * Chuyên mục blog (PG-08, PG-09 - TDD v2 mục 7.5). Hàm THUẦN, dùng chung cho `/blog`,
 * `/blog/chuyen-muc/[slug]`, `/blog/[slug]`, `feed.xml` và `sitemap.xml`; test ở
 * `test/blogCategories.test.ts`.
 */
import type { BlogCategory, Post } from './types';

/** Slug chuyên mục hợp lệ trên URL - giống ràng buộc slug bài. Lạ ⇒ không gọi backend. */
export const CATEGORY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isCategorySlug = (s: unknown): s is string =>
  typeof s === 'string' && s.length <= 80 && CATEGORY_SLUG_RE.test(s);

/** Đường dẫn trang chuyên mục. */
export const categoryPath = (slug: string) => `/blog/chuyen-muc/${slug}`;

/** Chỉ giữ hình dạng cần cho props ISR (không đẩy trường thừa vào HTML). */
export function slimCategories(rows: unknown): BlogCategory[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter(
      (c): c is BlogCategory =>
        !!c &&
        typeof c.id === 'string' &&
        typeof c.name === 'string' &&
        isCategorySlug((c as BlogCategory).slug)
    )
    .map((c) => ({ id: c.id, slug: c.slug, name: c.name }));
}

/**
 * Chuyên mục CÓ bài trong danh sách đã nạp - chip trỏ tới trang rỗng là ngõ cụt. Giữ
 * thứ tự của backend (`position`, rồi tên).
 */
export function usedCategories(categories: BlogCategory[], posts: Post[]): BlogCategory[] {
  const used = new Set(posts.map((p) => p.categoryId).filter(Boolean));
  return categories.filter((c) => used.has(c.id));
}

export const categoryOf = (
  categories: BlogCategory[],
  id: string | null | undefined
): BlogCategory | null => (id ? (categories.find((c) => c.id === id) ?? null) : null);

const shownAt = (p: Post): number => {
  const t = Date.parse(p.publishedAt || p.createdAt);
  return Number.isNaN(t) ? 0 : t;
};

export type PostLink = { slug: string; title: string };

/**
 * Bài trước (cũ hơn) / sau (mới hơn) CÙNG chuyên mục, theo ngày hiển thị. Bài không chuyên
 * mục thì so với các bài cũng không chuyên mục. Không theo thứ tự danh sách: danh sách
 * đưa bài GHIM lên đầu, nên "kế bên" trong danh sách không phải "kế bên" theo thời gian.
 */
export function postNeighbours(
  post: Post,
  posts: Post[]
): { prev: PostLink | null; next: PostLink | null } {
  const cat = post.categoryId ?? null;
  const same = posts
    .filter((p) => (p.categoryId ?? null) === cat && p.slug !== post.slug)
    .concat(post)
    .sort((a, b) => shownAt(a) - shownAt(b) || a.slug.localeCompare(b.slug));
  const i = same.findIndex((p) => p.slug === post.slug);
  const link = (p: Post | undefined): PostLink | null =>
    p ? { slug: p.slug, title: p.title } : null;
  return { prev: link(same[i - 1]), next: link(same[i + 1]) };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * "Cập nhật lần cuối" chỉ hiện khi bài được sửa SAU ngày đăng hơn 24 giờ (TDD 7.5) - sửa
 * lỗi chính tả ngay sau khi đăng không đáng một dòng riêng. Trả chuỗi ISO hoặc null.
 */
export function meaningfulUpdate(post: Post): string | null {
  if (!post.updatedAt) return null;
  const up = Date.parse(post.updatedAt);
  const pub = Date.parse(post.publishedAt || post.createdAt);
  if (Number.isNaN(up) || Number.isNaN(pub)) return null;
  return up - pub > DAY_MS ? post.updatedAt : null;
}
