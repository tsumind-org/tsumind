import React from 'react';
import { useRecoverBuildPlaceholder } from '../../lib/useRecoverBuildPlaceholder';
import Seo from '../../components/Seo';
import { Layout, Button, Icon } from '@tsumind/ui';
import PageHeader from '../../components/PageHeader';
import BlogList from '../../components/BlogList';
import { api } from '../../lib/api';
import type { BlogCategory, Post } from '../../lib/types';
import { keepStaleOnFailure } from '../../lib/isr';
import { slimCategories, usedCategories } from '../../lib/blogCategories';

type BlogIndexProps = {
  posts: Post[];
  failed: boolean;
  categories: BlogCategory[];
  chips: BlogCategory[];
};

export default function BlogIndex({ posts, failed, categories, chips }: BlogIndexProps) {
  const retrying = useRecoverBuildPlaceholder(failed);
  return (
    <Layout active="/blog" bare>
      <Seo
        title="Blog"
        path="/blog"
        description="Bài viết và hướng dẫn kỹ thuật trên TsuMIND."
        // Trang trống THẬT (backend trả lời, 0 bài) không xin lập chỉ mục. Lỗi tải thì KHÔNG noindex: đó là tạm thời.
        noindex={!failed && posts.length === 0}
      />
      <PageHeader
        eyebrow="Blog"
        title="Bài viết & góc nhìn kỹ thuật"
        description="Ghi chép từ quá trình xây và phát hành ứng dụng: kiến trúc, bảo mật, hiệu năng và những bài học đã trả giá."
        actions={
          <Button as="a" href="/search?type=post" variant="secondary">
            <Icon name="search" size={16} />
            Tìm bài viết
          </Button>
        }
      />
      <BlogList
        posts={posts}
        failed={failed}
        retrying={retrying}
        chips={chips}
        categories={categories}
        current={null}
        emptyTitle="Chưa có bài viết"
      />
      <p className="mx-auto max-w-6xl px-4 pb-10 text-sm text-fg-muted">
        Trước đây phần lớn bài ở đây do AI viết tự động. Tính năng này đã tạm dừng, xem{' '}
        <a className="text-link underline" href="/toa-soan-ai">
          Toà soạn AI
        </a>
        .
      </p>
    </Layout>
  );
}

export async function getStaticProps() {
  // Chuyên mục là phần phụ (PG-08): lượt gọi đó lỗi thì trang vẫn dựng, chỉ thiếu hàng
  // chip. Chỉ lượt gọi BÀI quyết định giữ-bản-cũ.
  const [r, rCats] = await Promise.all([api.posts(50), api.categories()]);
  const revalidate = keepStaleOnFailure(r.failed, '/blog');
  const categories = slimCategories(rCats.data);
  return {
    revalidate,
    props: {
      posts: r.data,
      failed: r.failed,
      categories,
      chips: usedCategories(categories, r.data),
    },
  };
}
