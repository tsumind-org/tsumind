import React from 'react';
import { useRecoverBuildPlaceholder } from '../../lib/useRecoverBuildPlaceholder';
import Seo from '../../components/Seo';
import ReportButton from '../../components/ReportButton';
import { Layout, EmptyState, Icon } from '@tsumind/ui';
import DocsLayout from '../../components/DocsLayout';
import { buildDocTree, docNeighbours } from '../../lib/docTree';
import type { DocBranch } from '../../lib/docTree';
import PageHeader from '../../components/PageHeader';
import { docCategory } from '../../lib/docCategories';
import { formatDateVN } from '../../lib/format';
import type { TocItem } from '@tsumind/ui';
import { api } from '../../lib/api';
import { extractHeadings, renderMarkdown } from '../../lib/md';
import type { GetStaticPropsContext } from 'next';
import type { Doc } from '../../lib/types';
import { routeParam } from '../../lib/identity';
import { keepStaleOnFailure, notFoundResult } from '../../lib/isr';

type DocPageProps = {
  doc: Doc | null;
  tree: DocBranch[];
  failed: boolean;
  slug: string;
  toc: TocItem[];
  html: string;
};

export default function DocPage({ doc, tree, failed, slug, toc, html }: DocPageProps) {
  const retrying = useRecoverBuildPlaceholder(failed);
  if (failed)
    return (
      <Layout active="/docs">
        <Seo title="Không tải được tài liệu" path={`/docs/${slug}`} noindex />
        <EmptyState
          kind="failed"
          icon="warning"
          title={retrying ? 'Đang cập nhật nội dung…' : 'Không tải được tài liệu'}
          explain={
            <>
              Tài liệu này có thể vẫn còn nguyên - lượt gọi tới máy chủ nội dung đã thất bại. Thử
              tải lại sau ít phút.
            </>
          }
          action={{ label: 'Về mục lục tài liệu', href: '/docs' }}
          className="my-10"
        />
      </Layout>
    );
  if (!doc)
    return (
      <Layout active="/docs">
        <Seo title="Không tìm thấy tài liệu" path={`/docs/${slug}`} noindex />
        <EmptyState
          icon="doc"
          title="Không tìm thấy tài liệu"
          explain="Đường dẫn này không trỏ tới tài liệu nào. Có thể nó đã được đổi slug."
          action={{ label: 'Về mục lục tài liệu', href: '/docs' }}
          className="my-10"
        />
      </Layout>
    );
  const cat = docCategory(doc.category);
  const { prev, next } = docNeighbours(tree, doc.slug);
  return (
    <Layout active="/docs" bare>
      <Seo title={doc.title} path={`/docs/${slug}`} type="article" />
      <PageHeader
        crumbs={[
          { label: 'Tài liệu', href: '/docs' },
          { label: cat.label, href: `/docs#cm-${cat.key}` },
          { label: doc.title },
        ]}
        eyebrow={cat.label}
        title={doc.title}
        meta={
          doc.updatedAt ? (
            <span className="inline-flex items-center gap-1.5 text-sm text-fg-muted">
              <Icon name="clock" size={15} />
              Cập nhật {formatDateVN(doc.updatedAt)}
            </span>
          ) : undefined
        }
      />
      <DocsLayout tree={tree} currentSlug={doc.slug} toc={toc}>
        <article>
          <div className="prose-tsu" dangerouslySetInnerHTML={{ __html: html }} />
          <p className="mt-8 text-sm text-fg-muted">
            Thấy nội dung sai hoặc vi phạm?{' '}
            <ReportButton targetType="DOC" targetSlug={doc.slug} targetTitle={doc.title} />
          </p>
          {(prev || next) && (
            <nav aria-label="Tài liệu kế tiếp" className="mt-12 grid gap-3 sm:grid-cols-2">
              {prev ? (
                <a
                  href={`/docs/${prev.slug}`}
                  className="rounded-lg border border-line bg-surface p-4 hover:border-line-strong transition-colors"
                >
                  <span className="text-xs text-fg-muted">← Trước</span>
                  <span className="mt-1 block font-semibold text-fg">{prev.title}</span>
                </a>
              ) : (
                <span />
              )}
              {next && (
                <a
                  href={`/docs/${next.slug}`}
                  className="rounded-lg border border-line bg-surface p-4 text-right hover:border-line-strong transition-colors"
                >
                  <span className="text-xs text-fg-muted">Tiếp theo →</span>
                  <span className="mt-1 block font-semibold text-fg">{next.title}</span>
                </a>
              )}
            </nav>
          )}
        </article>
      </DocsLayout>
    </Layout>
  );
}

/// 🔴 BA MÃ TRẠNG THÁI, KHÔNG PHẢI MỘT. Đọc trước khi gộp lại cho gọn.
///
/// Bản trước gọi `api.doc()` rồi render "Không tìm thấy tài liệu" cho MỌI trường
/// hợp nó trả về null - kể cả khi lượt gọi THẤT BẠI. Nghĩa là lúc content-service
/// hoặc database chết, một tài liệu đang tồn tại thật sẽ trả HTTP 200 kèm dòng chữ
/// "không tìm thấy". Với công cụ tìm kiếm đó là soft 404: nó gỡ URL khỏi chỉ mục,
/// và nó không đọc lại nữa vì ta đã trả lời 200 rất dứt khoát.
///
/// Đã xảy ra thật: ngày 28/10/2026 Neon treo compute và toàn bộ nội dung
/// tsudev.com biến mất khỏi mọi trang trong khi mọi trang vẫn 200 (xem
/// `lib/api.ts` § vì sao `Fetched` tồn tại).
///
///   gọi thất bại         -> 503, "không tải được"  -> crawler THỬ LẠI, không gỡ
///   gọi xong, null       -> 404, "không tìm thấy"  -> đúng, tài liệu này không có
///   gọi xong, có dữ liệu -> 200
// Không dựng trước slug nào lúc build: bài được dựng ở lượt xem ĐẦU TIÊN rồi nằm
// trong cache. 'blocking' để người đọc đầu tiên nhận trang hoàn chỉnh, không
// nhận khung rỗng rồi nháy nội dung vào.
export async function getStaticPaths() {
  return { paths: [], fallback: 'blocking' };
}

export async function getStaticProps({ params }: GetStaticPropsContext) {
  // Hai lượt gọi song song: tài liệu và danh sách (để dựng cây chuyên mục của
  // `DocsLayout`). Chỉ lượt gọi TÀI LIỆU quyết định giữ-bản-cũ; danh sách lỗi thì
  // trang vẫn có giá trị, chỉ thiếu cây.
  const [r, rList] = await Promise.all([api.doc(routeParam(params, 'slug')), api.docs()]);
  const doc = r.data;
  const revalidate = keepStaleOnFailure(r.failed, '/docs/[slug]');
  if (!r.failed && !doc) return notFoundResult(r.absent, '/docs/[slug]');
  // Mục lục dựng ở SERVER: dựng ở client thì nó nháy vào sau khi bài đã hiện,
  // và bố cục hai cột nhảy một nhịp ở mỗi lần tải trang.
  const toc = extractHeadings(doc?.contentMd || '');
  // HTML vẽ ở SERVER (ADR-0003, PR 4.2): `marked` chỉ chạy trong getStaticProps nên
  // Next bỏ nó khỏi gói JS trình duyệt - trang đọc công khai không nặng thêm.
  const html = renderMarkdown(doc?.contentMd || '');
  const tree = buildDocTree(rList.data || []);
  return {
    revalidate,
    props: { failed: r.failed, doc, tree, slug: routeParam(params, 'slug'), toc, html },
  };
}
