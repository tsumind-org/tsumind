import React from 'react';
import { useRecoverBuildPlaceholder } from '../../lib/useRecoverBuildPlaceholder';
import Seo from '../../components/Seo';
import { Layout, Card, EmptyState, Icon, Button } from '@tsumind/ui';
import PageHeader from '../../components/PageHeader';
import { docCategory } from '../../lib/docCategories';
import { formatDateVN } from '../../lib/format';
import { api } from '../../lib/api';
import { keepStaleOnFailure } from '../../lib/isr';
import { buildDocTree, recentDocs } from '../../lib/docTree';
import type { DocBranch } from '../../lib/docTree';

type RecentDoc = { slug: string; title: string; category: string | null; updatedAt: string };
type DocsIndexProps = {
  groups: DocBranch[];
  updated: Record<string, string>;
  recent: RecentDoc[];
  failed: boolean;
};

export default function DocsIndex({ groups, updated, recent, failed }: DocsIndexProps) {
  const retrying = useRecoverBuildPlaceholder(failed);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <Layout active="/docs" bare>
      <Seo
        title="Tài liệu"
        path="/docs"
        description="Hướng dẫn cài đặt, nhật ký thay đổi và cách xử lý sự cố cho các ứng dụng của TsuMIND."
      />
      <PageHeader
        eyebrow="Tài liệu"
        title="Hướng dẫn & tài liệu"
        description="Cài đặt, cập nhật và xử lý sự cố cho từng ứng dụng TsuMIND phát hành - kèm cách tự kiểm SHA-256 và chữ ký trước khi cài."
        meta={
          total > 0 ? (
            <span className="text-sm text-fg-muted">
              {total} tài liệu · {groups.length} chuyên mục
            </span>
          ) : undefined
        }
        actions={
          <Button as="a" href="/search?type=doc" variant="secondary">
            <Icon name="search" size={16} />
            Tìm trong tài liệu
          </Button>
        }
      />
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Kiểm `failed` TRƯỚC `length === 0` - xem lý do ở blog/index.tsx. */}
        {failed ? (
          <EmptyState
            kind="failed"
            icon="warning"
            title={retrying ? 'Đang cập nhật nội dung…' : 'Không tải được mục lục tài liệu'}
            explain="Máy chủ nội dung không trả lời. Tài liệu đã đăng vẫn còn nguyên; thử tải lại sau ít phút."
          />
        ) : (
          groups.length === 0 && (
            <EmptyState
              icon="doc"
              title="Chưa có tài liệu"
              explain="Tài liệu được viết kèm từng bản phát hành - hướng dẫn cài đặt, nhật ký thay đổi, xử lý sự cố - nên mục lục dày lên theo nhịp phát hành ứng dụng."
              action={{ label: 'Đọc blog', href: '/blog' }}
            />
          )
        )}

        {groups.length > 0 && (
          // F-16: bản trước là một cột thẻ chừa trống nửa phải màn hình rộng. Nay: lưới chuyên mục 2 cột +
          // cột "Cập nhật gần đây" ở >= 1024 px; dưới đó xếp chồng, "Cập nhật gần đây" xuống cuối.
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
            <div className="grid gap-6 md:grid-cols-2">
              {groups.map((g) => {
                const c = docCategory(g.key);
                return (
                  <section
                    key={g.key}
                    id={`cm-${g.key}`}
                    aria-labelledby={`cm-${g.key}-h`}
                    className="scroll-mt-24 min-w-0 rounded-lg border border-line bg-surface p-5"
                  >
                    <div className="mb-3 flex items-center gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-glow">
                        <Icon name={c.icon} size={18} />
                      </span>
                      <h2 id={`cm-${g.key}-h`} className="text-lg font-bold text-fg">
                        {g.label}
                      </h2>
                      <span className="text-sm text-fg-muted">{g.items.length}</span>
                    </div>
                    <ul className="-mx-2 space-y-0.5">
                      {g.items.map((d) => (
                        <li key={d.slug}>
                          <a
                            href={`/docs/${d.slug}`}
                            className="group flex items-start gap-2.5 rounded-md px-2 py-2 hover:bg-subtle transition-colors"
                          >
                            <span className="mt-0.5 text-fg-muted" aria-hidden="true">
                              <Icon name="doc" size={16} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-fg group-hover:text-link transition-colors text-balance">
                                {d.title}
                              </span>
                              {updated[d.slug] && (
                                <span className="mt-0.5 block text-xs text-fg-muted">
                                  Cập nhật {formatDateVN(updated[d.slug])}
                                </span>
                              )}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
            {recent.length > 0 && (
              <Card
                as="section"
                aria-labelledby="docs-recent-h"
                className="min-w-0 p-5 lg:sticky lg:top-20"
              >
                <h2
                  id="docs-recent-h"
                  className="mb-3 flex items-center gap-2 text-base font-bold text-fg"
                >
                  <Icon name="clock" size={16} />
                  Cập nhật gần đây
                </h2>
                <ol className="space-y-3">
                  {recent.map((d) => (
                    <li key={d.slug}>
                      <a href={`/docs/${d.slug}`} className="group block">
                        <span className="block text-sm font-medium text-fg group-hover:text-link transition-colors">
                          {d.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-fg-muted">
                          {docCategory(d.category).label} · {formatDateVN(d.updatedAt)}
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </Card>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}

export async function getStaticProps() {
  const r = await api.docs();
  const docs = r.data;
  const revalidate = keepStaleOnFailure(r.failed, '/docs');
  // `d.category` null ⇒ chuyên mục "Chung" (`docCategory`), khoá neo `#cm-general` - cùng khoá mà breadcrumb
  // của `/docs/[slug]` trỏ tới. Bản cũ gom vào nhóm "Khác" nên neo từ trang tài liệu không khớp mục nào.
  const groups = buildDocTree(docs);
  const updated: Record<string, string> = {};
  for (const d of docs) if (d.updatedAt) updated[d.slug] = d.updatedAt;
  const recent: RecentDoc[] = recentDocs(docs).map((d) => ({
    slug: d.slug,
    title: d.title,
    category: d.category ?? null,
    updatedAt: d.updatedAt as string,
  }));
  return { revalidate, props: { groups, updated, recent, failed: r.failed } };
}
