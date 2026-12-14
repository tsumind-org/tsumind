import React from 'react';
import { Card, Badge, Avatar, Icon, EmptyState } from '@tsumind/ui';
import { formatDateVN } from '../lib/format';
import { categoryOf, categoryPath } from '../lib/blogCategories';
import type { BlogCategory, Post } from '../lib/types';

/**
 * Thân trang danh sách blog, dùng chung cho `/blog` và `/blog/chuyen-muc/[slug]` (PG-08,
 * TDD v2 mục 7.5): hàng chip chuyên mục · bài nổi bật · lưới thẻ.
 *
 * Ngày HIỂN THỊ dạng tuyệt đối (DD/MM/YYYY), KHÔNG dạng tương đối: hai trang này là ISR -
 * HTML dựng sẵn có thể cũ hàng giờ, hydrate với giờ hiện tại qua mốc ngày là React #418
 * (đo production 14/11/2026). `test/isrPages.test.ts` canh mẫu này.
 */
const shownDate = (d: string | Date | null | undefined): string => (d ? formatDateVN(d) : '');

type Props = {
  posts: Post[];
  failed: boolean;
  retrying: boolean;
  /** Chuyên mục CÓ bài (chip). Rỗng ⇒ không vẽ hàng chip. */
  chips: BlogCategory[];
  /** Mọi chuyên mục đã nạp - để ghi tên chuyên mục trên thẻ. */
  categories: BlogCategory[];
  /** Slug chuyên mục đang xem; null ở `/blog`. */
  current: string | null;
  emptyTitle: string;
};

export default function BlogList({
  posts,
  failed,
  retrying,
  chips,
  categories,
  current,
  emptyTitle,
}: Props) {
  const [featured, ...rest] = posts;
  const byline = (p: Post) => (
    <div className="mt-4 flex items-center gap-2 text-xs text-fg-muted">
      <Avatar name={p.author?.displayName || 'TsuMIND'} size={22} />
      {p.author?.displayName || 'TsuMIND'} · {shownDate(p.publishedAt || p.createdAt)}
    </div>
  );
  // Thẻ của RIÊNG bài để nhận diện chủ đề khi lướt; chuyên mục đứng đầu (trừ khi đang
  // ở chính trang chuyên mục đó). Lọc theo thẻ nằm ở /search.
  const labels = (p: Post, n: number) => {
    const cat = categoryOf(categories, p.categoryId);
    const showCat = cat && cat.slug !== current;
    const tags = (p.tags || []).slice(0, n);
    if (!showCat && tags.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5 mb-3">
        {showCat && <Badge tone="brand">{cat.name}</Badge>}
        {tags.map((t: string) => (
          <Badge key={t} tone="neutral">
            {t}
          </Badge>
        ))}
      </div>
    );
  };
  const chip = (href: string, label: string, active: boolean) => (
    <li key={href}>
      <a
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors ${
          active
            ? 'border-accent bg-glow font-semibold text-fg'
            : 'border-line text-fg-secondary hover:border-line-strong hover:text-fg'
        }`}
      >
        {label}
      </a>
    </li>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {chips.length > 0 && (
        <nav aria-label="Chuyên mục blog" className="mb-8">
          <ul className="flex flex-wrap gap-2">
            {chip('/blog', 'Tất cả', current === null)}
            {chips.map((c) => chip(categoryPath(c.slug), c.name, c.slug === current))}
          </ul>
        </nav>
      )}

      {/* Kiểm `failed` TRƯỚC `length === 0`: gọi thất bại thì danh sách cũng rỗng, nên
          đảo thứ tự là nhánh lỗi không bao giờ chạy tới. */}
      {failed ? (
        <EmptyState
          kind="failed"
          icon="warning"
          title={retrying ? 'Đang cập nhật nội dung…' : 'Không tải được danh sách bài viết'}
          explain="Máy chủ nội dung không trả lời, nên đây không phải là một blog trống - các bài đã đăng vẫn còn nguyên. Thử tải lại sau ít phút."
        />
      ) : (
        posts.length === 0 && (
          <EmptyState
            icon="doc"
            title={emptyTitle}
            explain="Bài viết do tác giả đăng thủ công, nên khoảng trống giữa hai bài là bình thường."
            action={{ label: 'Tìm trong toàn bộ nội dung', href: '/search' }}
          />
        )
      )}

      {featured && (
        <Card
          as="a"
          hover
          href={`/blog/${featured.slug}`}
          className="group mb-8 grid overflow-hidden md:grid-cols-[1.1fr_1fr]"
        >
          <div className="relative min-h-44 tsu-cta-bg flex items-center justify-center border-b md:border-b-0 md:border-r border-line">
            {featured.coverImageUrl ? (
              <img
                src={featured.coverImageUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <span className="inline-flex h-16 w-16 items-center justify-center rounded-lg bg-surface shadow-sm">
                <Icon name="doc" size={30} />
              </span>
            )}
          </div>
          <div className="p-6 md:p-8 flex flex-col">
            <span className="mb-3 text-xs font-semibold text-accent">Bài mới nhất</span>
            {labels(featured, 3)}
            <h2 className="text-2xl font-bold text-fg leading-snug group-hover:text-link transition-colors text-balance">
              {featured.title}
            </h2>
            <p className="mt-3 text-fg-secondary line-clamp-3">{featured.excerpt}</p>
            <div className="mt-auto">{byline(featured)}</div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((p: Post) => (
          <Card
            key={p.id}
            as="a"
            href={`/blog/${p.slug}`}
            hover
            className="p-5 flex flex-col group"
          >
            {labels(p, 2)}
            <h2 className="text-lg font-bold text-fg leading-snug group-hover:text-link transition-colors text-balance">
              {p.title}
            </h2>
            <p className="mt-2 text-sm text-fg-muted flex-1 line-clamp-3">{p.excerpt}</p>
            {byline(p)}
          </Card>
        ))}
      </div>
    </div>
  );
}
