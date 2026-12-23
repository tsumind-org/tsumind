import React, { useState } from 'react';
import ReportButton from '../../components/ReportButton';
import {
  Layout,
  Card,
  Badge,
  Button,
  Icon,
  CommandStrip,
  ECOSYSTEM_APPS,
  INSTALL_TARGETS,
  installCommands,
  installPlan,
  ECO_CATEGORY_LABEL,
  MAIN_URL,
} from '@tsumind/ui';
import type { EcoApp, InstallTarget } from '@tsumind/ui';
import type { GetStaticPropsContext } from 'next';
import Seo from '../../components/Seo';
import PageHeader from '../../components/PageHeader';
import PartnerLink from '../../components/PartnerLink';
import EcoIcon from '../../components/EcoIcon';
import InstallCommands from '../../components/InstallCommands';
import PlatformRow, { platformsOf } from '../../components/PlatformRow';
import ExternalArrow from '../../components/ExternalArrow';
import DownloadModal from '../../components/DownloadModal';
import { installNote } from '../../components/EcoAppCard';
import { ribbonSrLabel } from '../../components/EcoRibbon';
import { api } from '../../lib/api';
import { renderMarkdown } from '../../lib/md';
import { routeParam } from '../../lib/identity';
import { formatDateVN } from '../../lib/format';
import { isStoppedRelease } from '../../lib/releasePlatform';
import { keepStaleOnFailure, notFoundResult } from '../../lib/isr';
import { useRecoverBuildPlaceholder } from '../../lib/useRecoverBuildPlaceholder';
import type { Project, ProjectRelease, ReleasePlatform, SearchHit } from '../../lib/types';
import { appJsonLd } from '../../lib/appJsonLd';
import { useGuessedTarget } from '../../lib/useGuessedTarget';

/**
 * Chi tiết một ứng dụng (TDD v2 mục 7.4, PG-07). `slug` = `EcoApp.id`.
 *
 * Phần TĨNH (tên, mô tả, nền tảng, kênh cài, website) từ `ECOSYSTEM_APPS` - luôn có, kể cả khi backend
 * chết. Phần ĐỘNG: nếu có `Project` cùng slug thì lấy mô tả Markdown + bản phát hành đã niêm phong qua đúng
 * đường của `/projects/[slug]`. App không có `Project` vẫn có trang đầy đủ; mục Phát hành chỉ dẫn trang tải của website sản phẩm
 * (KHÔNG GitHub - PRODUCT_POLICY 3.10, HD-0220).
 *
 * ISR (AR-04): slug lạ ⇒ 404 cache 7 ngày; lỗi backend lúc chạy ⇒ `keepStaleOnFailure` NÉM để giữ bản tốt.
 */

const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const;

const TABS = [
  { id: 'tong-quan', label: 'Tổng quan' },
  { id: 'cai-dat', label: 'Cài đặt' },
  { id: 'phat-hanh', label: 'Phát hành' },
  { id: 'tai-lieu', label: 'Tài liệu' },
  { id: 'bai-viet', label: 'Bài viết' },
] as const;

// Liên kết bài ↔ app thật chưa có (P7) ⇒ "Tài liệu"/"Bài viết" lọc qua tìm kiếm theo tên app (TDD 7.4).
const RELATED_LIMIT = 5;

// Một kết quả liên quan, chỉ giữ trường trang cần (props ISR nằm trong R2 - giữ nhỏ).
type Related = { slug: string; title: string; date: string | null };

function toRelated(hits: SearchHit[], kind: SearchHit['kind']): Related[] {
  return hits
    .filter((h) => h.kind === kind)
    .slice(0, RELATED_LIMIT)
    .map((h) => ({
      slug: h.slug,
      title: h.title,
      date: (h.kind === 'doc' ? h.updatedAt : (h.publishedAt ?? h.createdAt)) || null,
    }));
}

// Đích cài đoán từ UA ⇒ nền tảng bản phát hành tương ứng (APT/DNF đều là bản Linux).
const RELEASE_PLATFORM_OF: Record<InstallTarget, ReleasePlatform> = {
  windows: 'WINDOWS',
  debian: 'LINUX',
  fedora: 'LINUX',
};

type Props = {
  id: string;
  project: Project | null;
  releases: ProjectRelease[];
  failed: boolean;
  html: string;
  docs: Related[];
  posts: Related[];
};

export default function AppDetail({
  id,
  project,
  releases: tatCa,
  failed,
  html,
  docs,
  posts,
}: Props) {
  const retrying = useRecoverBuildPlaceholder(failed);
  const [moTai, setMoTai] = useState(false);
  // `id` luôn có trong danh mục: slug lạ đã 404 ở getStaticProps.
  const app = ECOSYSTEM_APPS.find((a) => a.id === id) as EcoApp;
  const releases = project ? tatCa.filter((r) => !isStoppedRelease(r.platform, project.slug)) : [];
  // Trang tải ngoài (website sản phẩm) - KHÔNG BAO GIỜ GitHub của hệ (PRODUCT_POLICY 3.10, HD-0220).
  const downloadPage = app.releases ?? app.website;
  // Chỉ chạy trên trình duyệt, chưa có bản cài nào ⇒ không nói "trang tải", "phiên bản".
  const webOnly = Boolean(app.web) && app.platforms.length === 0;
  // Nút "Tải về" chính theo nền tảng đoán từ UA (máy chủ vẽ Windows, trình duyệt đổi sau hydrat).
  const target = useGuessedTarget();
  const targetMeta = INSTALL_TARGETS.find((t) => t.id === target)!;
  const suggested = releases.find(
    (r) => r.platform === RELEASE_PLATFORM_OF[target] && Boolean(r.downloadPath)
  );
  // Cài nhanh: một dòng lệnh cho đúng đích; đích không có kênh ⇒ kênh ưu tiên nhất của app.
  const plan = installPlan([app], target);
  const firstChannel = installCommands(app)[0];
  const quick = plan.cmd
    ? { cmd: plan.cmd, label: targetMeta.label }
    : firstChannel
      ? { cmd: firstChannel.cmd, label: firstChannel.channel }
      : null;
  // Tổng kiểm của bản được gợi ý, không thì bản niêm phong mới nhất (danh sách đã xếp mới trước).
  const sealed = suggested?.sha256 ? suggested : releases.find((r) => r.sha256);
  const searchHref = (type: 'doc' | 'post') =>
    `/search?q=${encodeURIComponent(app.name)}&type=${type}`;

  return (
    <Layout active="/apps" bare>
      <Seo
        title={app.name}
        path={`/apps/${app.id}`}
        description={app.tagline}
        jsonLd={appJsonLd(app, MAIN_URL, project?.version)}
      />
      <PageHeader
        crumbs={[
          { label: 'Ứng dụng', href: '/apps' },
          { label: ECO_CATEGORY_LABEL[app.category], href: `/apps?nhom=${app.category}` },
          { label: app.name },
        ]}
        eyebrow={
          <EcoIcon
            name={app.name}
            logo={app.logo}
            logoLight={app.logoLight}
            tint={app.tint}
            icon={app.icon}
            size={56}
            eager
          />
        }
        title={app.name}
        description={app.tagline}
        meta={
          <>
            <Badge tone="neutral">{ECO_CATEGORY_LABEL[app.category]}</Badge>
            <Badge tone={app.openSource ? 'success' : 'outline'}>
              {app.openSource ? 'OPEN' : 'PRIVATE'}
            </Badge>
            <span className="sr-only">{ribbonSrLabel(app.openSource)}</span>
          </>
        }
        actions={
          <>
            {suggested?.downloadPath ? (
              <>
                <Button as="a" href={suggested.downloadPath}>
                  <Icon name="download" size={16} />
                  Tải về cho {targetMeta.label}
                  <span className="font-mono text-xs">v{suggested.version}</span>
                </Button>
                {releases.length > 1 && (
                  <Button variant="ghost" onClick={() => setMoTai(true)}>
                    Tất cả {releases.length} bản
                  </Button>
                )}
              </>
            ) : (
              releases.length > 0 && (
                <Button onClick={() => setMoTai(true)}>
                  <Icon name="download" size={16} />
                  Tải về · {releases.length} bản
                </Button>
              )
            )}
            {app.website && (
              <Button as="a" href={app.website} variant="ghost" {...NEW_TAB}>
                Website
                <ExternalArrow />
                <span className="sr-only"> (mở tab mới)</span>
              </Button>
            )}
            <PartnerLink id={app.id} name={app.name} />
            {app.releases && (
              <Button as="a" href={app.releases} variant="ghost" {...NEW_TAB}>
                <Icon name="download" size={16} />
                Tải bản mới nhất
                <span className="sr-only"> (mở tab mới)</span>
              </Button>
            )}
          </>
        }
      />

      {project && releases.length > 0 && (
        <DownloadModal
          open={moTai}
          onClose={() => setMoTai(false)}
          project={project}
          releases={releases}
        />
      )}

      {/* Tab là liên kết neo trong MỘT trang (TDD 7.4) - không tải lại, không trạng thái ẩn. */}
      <nav
        aria-label={`Các mục của ${app.name}`}
        className="sticky top-16 z-10 border-b border-line bg-base"
      >
        <ul className="max-w-6xl mx-auto flex gap-1 overflow-x-auto px-4 [scrollbar-width:none]">
          {TABS.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.id}`}
                className="inline-flex h-11 items-center whitespace-nowrap px-3 text-sm font-medium text-fg-secondary hover:text-fg"
              >
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="space-y-12 min-w-0">
          <section id="tong-quan" aria-labelledby="h-tong-quan" className="scroll-mt-32">
            <h2 id="h-tong-quan" className="text-xl font-semibold text-fg mb-3">
              Tổng quan
            </h2>
            {html ? (
              <div className="prose-tsu" dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
              <p className="text-fg-secondary">{app.tagline}</p>
            )}
            {project && (
              <p className="mt-6 text-sm text-fg-muted">
                Thấy nội dung sai hoặc vi phạm?{' '}
                <ReportButton
                  targetType={project.kind === 'APP' ? 'APP' : 'PROJECT'}
                  targetSlug={project.slug}
                  targetTitle={project.name}
                />
              </p>
            )}
            <PlatformRow platforms={platformsOf(app)} other={app.otherPlatforms} />
          </section>

          <section id="cai-dat" aria-labelledby="h-cai-dat" className="scroll-mt-32">
            <h2 id="h-cai-dat" className="text-xl font-semibold text-fg mb-3">
              Cài đặt
            </h2>
            {webOnly && (
              <p className="text-sm text-fg-secondary">
                Không cần cài: mở{' '}
                <a className="text-link underline" href={app.website} {...NEW_TAB}>
                  website {app.name}
                  <span className="sr-only"> (mở tab mới)</span>
                </a>{' '}
                là dùng được ngay trên trình duyệt.
              </p>
            )}
            <InstallCommands name={app.name} item={app} note={installNote(app)} />
            <p className="mt-4 text-sm text-fg-secondary">
              Cài nhiều ứng dụng một lượt hoặc tự kiểm tệp tải về:{' '}
              <a className="text-link underline" href="/install">
                Hướng dẫn cài bằng lệnh
              </a>
              .
            </p>
          </section>

          <section id="phat-hanh" aria-labelledby="h-phat-hanh" className="scroll-mt-32">
            <h2 id="h-phat-hanh" className="text-xl font-semibold text-fg mb-3">
              Phát hành
            </h2>
            {failed ? (
              <p className="text-sm text-fg-muted" role="status">
                {retrying
                  ? 'Đang cập nhật danh sách bản phát hành…'
                  : 'Chưa tải được danh sách bản phát hành - thử lại sau ít phút.'}
              </p>
            ) : releases.length > 0 ? (
              <ul className="divide-y divide-line rounded-lg border border-line">
                {releases.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 p-3">
                    <span className="font-mono text-sm text-fg">v{r.version}</span>
                    <span className="text-sm text-fg-secondary">
                      {r.platform}
                      {r.arch ? ` · ${r.arch}` : ''}
                    </span>
                    {r.publishedAt && (
                      <span className="text-xs text-fg-muted">{formatDateVN(r.publishedAt)}</span>
                    )}
                    {r.signature && (
                      <Badge tone="success" icon={<Icon name="check" size={12} />}>
                        Đã ký
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-secondary">
                {downloadPage && !webOnly ? (
                  <>
                    Bản mới nhất và ghi chú phát hành nằm ở{' '}
                    <a className="text-link underline" href={downloadPage} {...NEW_TAB}>
                      trang tải của sản phẩm
                      <span className="sr-only"> (mở tab mới)</span>
                    </a>
                    .
                  </>
                ) : (
                  'Chưa có bản cài đặt công khai.'
                )}
              </p>
            )}
          </section>

          <RelatedSection
            id="tai-lieu"
            title="Tài liệu"
            items={docs}
            hrefOf={(slug) => `/docs/${encodeURIComponent(slug)}`}
            moreHref={searchHref('doc')}
            moreLabel={`Tìm thêm tài liệu về ${app.name}`}
            empty={
              app.website ? (
                <>
                  Chưa có tài liệu về {app.name} trên tsumind.com - xem hướng dẫn trên{' '}
                  <a className="text-link underline" href={app.website} {...NEW_TAB}>
                    website sản phẩm
                    <span className="sr-only"> (mở tab mới)</span>
                  </a>
                  .
                </>
              ) : (
                <>Chưa có tài liệu về {app.name}.</>
              )
            }
          />

          <RelatedSection
            id="bai-viet"
            title="Bài viết"
            items={posts}
            hrefOf={(slug) => `/blog/${encodeURIComponent(slug)}`}
            moreHref={searchHref('post')}
            moreLabel={`Tìm thêm bài viết về ${app.name}`}
            empty={<>Chưa có bài viết nào nhắc tới {app.name}.</>}
          />
        </div>

        <aside className="min-w-0 space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-fg mb-2">Thông tin</h2>
            <dl className="text-sm">
              <div className="flex justify-between gap-4 py-2 border-b border-line">
                <dt className="text-fg-muted">Phiên bản</dt>
                <dd className="font-mono text-fg-secondary">
                  {project?.version
                    ? `v${project.version}`
                    : webOnly
                      ? 'Bản web'
                      : 'Xem trang phát hành'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-line">
                <dt className="text-fg-muted">Nhóm</dt>
                <dd className="text-fg-secondary">{ECO_CATEGORY_LABEL[app.category]}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-fg-muted">Mã nguồn</dt>
                <dd className="text-fg-secondary">
                  {/* Không liên kết tới repo (PRODUCT_POLICY 3.7.7 + 3.10, HD-0220); repo Public ⇒ nói đúng là mã nguồn mở. */}
                  {app.openSource ? 'Mã nguồn mở' : 'Không công bố'}
                </dd>
              </div>
            </dl>
          </Card>
          {(quick || sealed) && (
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold text-fg">Cài nhanh</h2>
              {quick && (
                <CommandStrip
                  cmd={quick.cmd}
                  label={quick.label}
                  copyLabel={`Sao chép lệnh cài ${app.name} (${quick.label})`}
                />
              )}
              {sealed?.sha256 && (
                <div className="space-y-2">
                  <CommandStrip
                    cmd={sealed.sha256}
                    label="SHA-256"
                    copyLabel={`Sao chép SHA-256 của ${app.name} v${sealed.version}`}
                  />
                  <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                    <span className="font-mono">
                      v{sealed.version} · {sealed.fileName ?? sealed.platform}
                    </span>
                    {sealed.signature && (
                      <Badge tone="success" icon={<Icon name="check" size={12} />}>
                        Chữ ký Ed25519
                      </Badge>
                    )}
                  </p>
                </div>
              )}
              <p className="text-sm">
                <a className="text-link underline" href="/install#tu-kiem">
                  Cách tự kiểm tra →
                </a>
              </p>
            </Card>
          )}
        </aside>
      </div>
    </Layout>
  );
}

function RelatedSection({
  id,
  title,
  items,
  hrefOf,
  moreHref,
  moreLabel,
  empty,
}: {
  id: string;
  title: string;
  items: Related[];
  hrefOf: (slug: string) => string;
  moreHref: string;
  moreLabel: string;
  empty: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`h-${id}`} className="scroll-mt-32">
      <h2 id={`h-${id}`} className="text-xl font-semibold text-fg mb-3">
        {title}
      </h2>
      {items.length > 0 ? (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {items.map((it) => (
            <li key={it.slug} className="flex flex-wrap items-baseline justify-between gap-x-4 p-3">
              <a
                className="text-sm text-fg hover:text-primary hover:underline"
                href={hrefOf(it.slug)}
              >
                {it.title}
              </a>
              {it.date && <span className="text-xs text-fg-muted">{formatDateVN(it.date)}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-fg-secondary">{empty}</p>
      )}
      <p className="mt-3 text-sm">
        <a className="text-link underline" href={moreHref}>
          {moreLabel}
        </a>
      </p>
    </section>
  );
}

// Dựng trước mọi app trong danh mục lúc build; slug lạ dựng theo yêu cầu rồi 404 (cache 7 ngày).
export async function getStaticPaths() {
  return { paths: ECOSYSTEM_APPS.map((a) => ({ params: { slug: a.id } })), fallback: 'blocking' };
}

export async function getStaticProps({ params }: GetStaticPropsContext) {
  const slug = routeParam(params, 'slug');
  const app = ECOSYSTEM_APPS.find((a) => a.id === slug);
  if (!app) return notFoundResult(undefined, '/apps/[slug]');
  const q = (type: 'doc' | 'post') =>
    new URLSearchParams({ q: app.name, type, page_size: String(RELATED_LIMIT) }).toString();
  const [r, rRel, rDocs, rPosts] = await Promise.all([
    api.project(slug),
    api.projectReleases(slug),
    api.searchPosts(q('doc')),
    api.searchPosts(q('post')),
  ]);
  // Không có Project cùng slug là BÌNH THƯỜNG (app phát hành qua website sản phẩm) - không 404.
  // Tìm kiếm lỗi cũng tính là lỗi: NÉM để giữ bản tốt, đừng cache mục "chưa có" sai 24 giờ.
  const failed = r.failed || (Boolean(r.data) && rRel.failed) || rDocs.failed || rPosts.failed;
  const revalidate = keepStaleOnFailure(failed, '/apps/[slug]');
  const project = r.data ?? null;
  const html = project?.descriptionMd ? renderMarkdown(project.descriptionMd) : '';
  return {
    revalidate,
    props: {
      id: app.id,
      project,
      releases: project ? rRel.data : [],
      failed,
      html,
      docs: toRelated(rDocs.data.data, 'doc'),
      posts: toRelated(rPosts.data.data, 'post'),
    },
  };
}
