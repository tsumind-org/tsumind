import React from 'react';
import { useRecoverBuildPlaceholder } from '../../../lib/useRecoverBuildPlaceholder';
import Seo from '../../../components/Seo';
import { Layout, Button, Icon } from '@tsumind/ui';
import PageHeader from '../../../components/PageHeader';
import BlogList from '../../../components/BlogList';
import { api } from '../../../lib/api';
import type { GetStaticPropsContext } from 'next';
import type { BlogCategory, Post } from '../../../lib/types';
import { routeParam } from '../../../lib/identity';
import { keepStaleOnFailure, notFoundResult } from '../../../lib/isr';
import {
  categoryPath,
  isCategorySlug,
  slimCategories,
  usedCategories,
} from '../../../lib/blogCategories';

/**
 * `/blog/chuyen-muc/[slug]` (PG-08, TDD v2 mục 7.5, IA-06): bài của MỘT chuyên mục, cùng
 * thân trang với `/blog` (`components/BlogList.tsx`), kèm RSS riêng `feed.xml?category=`.
 * ISR như mọi trang đọc công khai (`test/isrPages.test.ts`).
 */
type Props = {
  category: BlogCategory;
  posts: Post[];
  failed: boolean;
  categories: BlogCategory[];
  chips: BlogCategory[];
};

export default function BlogCategoryPage({ category, posts, failed, categories, chips }: Props) {
  const retrying = useRecoverBuildPlaceholder(failed);
  const feed = `/feed.xml?category=${category.slug}`;
  return (
    <Layout active="/blog" bare>
      <Seo
        title={`${category.name} - Blog`}
        path={categoryPath(category.slug)}
        description={`Bài viết chuyên mục ${category.name} trên blog TsuMIND.`}
      />
      <PageHeader
        crumbs={[{ label: 'Blog', href: '/blog' }, { label: category.name }]}
        eyebrow="Chuyên mục"
        title={category.name}
        actions={
          <Button as="a" href={feed} variant="secondary">
            <Icon name="rss" size={16} />
            RSS chuyên mục
          </Button>
        }
      />
      <BlogList
        posts={posts}
        failed={failed}
        retrying={retrying}
        chips={chips}
        categories={categories}
        current={category.slug}
        emptyTitle="Chuyên mục này chưa có bài viết"
      />
    </Layout>
  );
}

// Không dựng trước slug nào: dựng ở lượt xem đầu rồi nằm trong cache (như `/blog/[slug]`).
export async function getStaticPaths() {
  return { paths: [], fallback: 'blocking' };
}

export async function getStaticProps({ params }: GetStaticPropsContext) {
  const slug = routeParam(params, 'slug');
  // Slug sai dạng ⇒ 404 ngay, không gọi backend (crawler đoán URL không đánh thức Neon).
  if (!isCategorySlug(slug)) return notFoundResult(undefined, '/blog/chuyen-muc/[slug]');
  const [rCats, r, rAll] = await Promise.all([
    api.categories(),
    api.posts(50, { category: slug }),
    api.posts(50),
  ]);
  // Không biết chuyên mục có tồn tại hay không khi chính danh sách chuyên mục lỗi ⇒ coi là
  // thất bại (giữ bản cũ), KHÔNG trả 404 - 404 sẽ được cache 7 ngày.
  const revalidate = keepStaleOnFailure(r.failed || rCats.failed, '/blog/chuyen-muc/[slug]');
  const categories = slimCategories(rCats.data);
  const category = categories.find((c) => c.slug === slug);
  if (!rCats.failed && !category) return notFoundResult(undefined, '/blog/chuyen-muc/[slug]');
  // Hàng chip là phần phụ: danh sách tổng lỗi thì chỉ còn chip của chuyên mục đang xem.
  const chips = rAll.failed
    ? categories.filter((c) => c.slug === slug)
    : usedCategories(categories, rAll.data);
  return {
    revalidate,
    props: {
      category: category ?? { id: '', slug, name: slug },
      posts: r.data,
      failed: r.failed || rCats.failed,
      categories,
      chips,
    },
  };
}
