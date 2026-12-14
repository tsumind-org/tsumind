import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Layout, Badge, EmptyState, Icon, MAIN_URL } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { useRecoverBuildPlaceholder } from '../lib/useRecoverBuildPlaceholder';
import { api } from '../lib/api';
import { keepStaleOnFailure } from '../lib/isr';
import { renderMarkdown } from '../lib/md';
import { formatDateVN } from '../lib/format';
import { buildChangelog, changelogApps, type ChangelogEntry } from '../lib/changelog';
import type { ReleasePlatform } from '../lib/types';

/**
 * `/changelog` (PG-11, TDD 7.7, F-18): dòng thời gian bản phát hành đã công bố, lọc theo app bằng
 * `?app=<slug>` (lọc ở trình duyệt - trang ISR không đọc tham số lúc dựng). RSS riêng
 * `feed.xml?type=release`. ISR như mọi trang đọc công khai (`test/isrPages.test.ts`).
 */
type Entry = ChangelogEntry & { notesHtml: string };
type Props = { entries: Entry[]; apps: { slug: string; name: string }[]; failed: boolean };

const PLATFORM_LABEL: Record<ReleasePlatform, string> = {
  WINDOWS: 'Windows',
  ANDROID: 'Android',
  MACOS: 'macOS',
  LINUX: 'Linux',
  WEB: 'Web',
  SOURCE: 'Mã nguồn',
};

const chip = (on: boolean) =>
  `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
    on
      ? 'border-primary bg-primary text-on-primary'
      : 'border-line bg-surface text-fg-secondary hover:border-line-strong hover:text-fg'
  }`;

export default function Changelog({ entries, apps, failed }: Props) {
  const retrying = useRecoverBuildPlaceholder(failed);
  const router = useRouter();
  // Bộ lọc SỐNG trong URL (không state riêng): chia sẻ được, nút lùi trả lại đúng bộ lọc.
  const raw = typeof router.query.app === 'string' ? router.query.app : '';
  const app = apps.some((a) => a.slug === raw) ? raw : '';
  const setApp = (slug: string) => {
    void router.replace({ pathname: '/changelog', query: slug ? { app: slug } : {} }, undefined, {
      shallow: true,
      scroll: false,
    });
  };
  const shown = app ? entries.filter((e) => e.projectSlug === app) : entries;
  const feed = `${MAIN_URL}/feed.xml?type=release`;

  return (
    <Layout active="/changelog" bare>
      <Seo
        title="Nhật ký phát hành"
        path="/changelog"
        description="Mọi bản phát hành đã công bố của các ứng dụng TsuMIND: phiên bản, ngày, nền tảng và ghi chú thay đổi. Tệp có SHA-256 và chữ ký Ed25519 do máy chủ tạo."
        noindex={entries.length === 0}
      />
      <Head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Bản phát hành TsuMIND"
          href={feed}
        />
      </Head>
      <PageHeader
        width="narrow"
        eyebrow="Phát hành"
        title="Nhật ký phát hành"
        description="Bản phát hành đã công bố, mới nhất trước. Mỗi tệp tải về có SHA-256 và chữ ký Ed25519 do máy chủ tạo."
        actions={
          <a
            href="/feed.xml?type=release"
            className="inline-flex items-center gap-1.5 text-sm text-link underline"
          >
            <Icon name="rss" size={16} />
            RSS bản phát hành
          </a>
        }
      />
      <div className="max-w-4xl mx-auto px-4 pb-16">
        {failed ? (
          <EmptyState
            kind="failed"
            icon="warning"
            title={retrying ? 'Đang cập nhật nội dung…' : 'Không tải được nhật ký phát hành'}
            explain="Lượt gọi tới máy chủ nội dung đã thất bại. Thử tải lại sau ít phút."
          />
        ) : entries.length === 0 ? (
          <EmptyState
            icon="download"
            title="Chưa có bản phát hành nào"
            explain="Khi một ứng dụng phát hành bản mới trên TsuMIND, bản đó sẽ xuất hiện ở đây."
          />
        ) : (
          <>
            {apps.length > 1 && (
              <div
                className="-mx-4 mb-6 flex items-center gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
                role="group"
                aria-label="Lọc theo ứng dụng"
              >
                <button
                  type="button"
                  className={chip(app === '')}
                  onClick={() => setApp('')}
                  aria-pressed={app === ''}
                >
                  Mọi ứng dụng
                </button>
                {apps.map((a) => (
                  <button
                    key={a.slug}
                    type="button"
                    className={chip(app === a.slug)}
                    onClick={() => setApp(app === a.slug ? '' : a.slug)}
                    aria-pressed={app === a.slug}
                  >
                    {a.name}
                  </button>
                ))}
              </div>
            )}
            <p className="mb-4 text-sm text-fg-muted" aria-live="polite">
              {shown.length} bản phát hành
            </p>
            <ol className="relative border-l border-line pl-6">
              {shown.map((e) => (
                <li key={e.id} id={e.id} className="relative mb-10 scroll-mt-24 last:mb-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-primary bg-bg"
                  />
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-lg font-semibold text-fg">
                      <a href={e.href} className="hover:text-primary hover:underline">
                        {e.projectName}
                      </a>{' '}
                      <span className="font-mono">{e.version}</span>
                    </h2>
                    {e.publishedAt && (
                      <time dateTime={e.publishedAt} className="text-sm text-fg-muted">
                        {formatDateVN(e.publishedAt)}
                      </time>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {e.platforms.map((p) => (
                      <Badge key={p}>{PLATFORM_LABEL[p]}</Badge>
                    ))}
                    {e.signed && (
                      <span className="inline-flex items-center gap-1 text-xs text-fg-secondary">
                        <Icon name="shield" size={14} />
                        Đã ký Ed25519
                      </span>
                    )}
                  </div>
                  {e.notesHtml ? (
                    <div
                      className="prose-tsu mt-3 min-w-0 break-words"
                      dangerouslySetInnerHTML={{ __html: e.notesHtml }}
                    />
                  ) : (
                    <p className="mt-3 text-sm text-fg-secondary">
                      Bản này không có ghi chú phát hành.
                    </p>
                  )}
                  <p className="mt-3 text-sm">
                    <a className="text-link underline" href={e.href}>
                      Tải về và kiểm chữ ký
                    </a>
                  </p>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </Layout>
  );
}

export async function getStaticProps() {
  // Trần 50 dự án (trần của content-service); mỗi dự án trả MỌI bản đang công bố của kênh STABLE.
  const r = await api.releases(50);
  const revalidate = keepStaleOnFailure(r.failed, '/changelog');
  const list = buildChangelog(r.data);
  const entries: Entry[] = list.map((e) => ({
    ...e,
    notesHtml: e.notesMd ? renderMarkdown(e.notesMd) : '',
  }));
  return { revalidate, props: { entries, apps: changelogApps(list), failed: r.failed } };
}
