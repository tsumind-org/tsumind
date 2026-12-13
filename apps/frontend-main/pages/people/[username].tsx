import React from 'react';
import { useRecoverBuildPlaceholder } from '../../lib/useRecoverBuildPlaceholder';
import Seo from '../../components/Seo';
import { Layout, Card, Avatar, EmptyState, ECOSYSTEM_APPS } from '@tsumind/ui';
import { api } from '../../lib/api';
import { routeParam } from '../../lib/identity';
import { keepStaleOnFailure } from '../../lib/isr';
import type { GetStaticPropsContext } from 'next';
import type { PublicProfile } from '../../lib/types';

type PersonProps = { person: PublicProfile | null; failed: boolean; username: string };

// Hồ sơ bật/tắt bất cứ lúc nào: giữ nhịp dựng lại NGẮN cả khi 404 (khác bài viết 7 ngày), để hồ sơ vừa bật hiện sớm.
const REVALIDATE_PERSON_SECONDS = 60 * 60;

/**
 * Repo đã đóng góp (máy chủ trả, theo ID GitHub đã xác minh) → app trong danh bạ `ecosystem.ts`. App fork ghi rõ "qua
 * dự án gốc": người đóng góp repo gốc (vd. LocalSend) không viết mã cho TsuMIND - không nói quá. Repo không còn trong
 * danh bạ thì bỏ qua (không hiện tên repo trần).
 */
function contributedApps(repos: readonly string[]) {
  const set = new Set(repos);
  return ECOSYSTEM_APPS.filter((a) => a.repo && set.has(a.repo)).map((a) => ({
    id: a.id,
    name: a.name,
    website: a.website,
    upstream: a.upstream,
  }));
}

export default function Person({ person, failed, username }: PersonProps) {
  const retrying = useRecoverBuildPlaceholder(failed);
  if (failed)
    return (
      <Layout active="/team">
        <EmptyState
          kind="failed"
          icon="warning"
          title={retrying ? 'Đang cập nhật nội dung…' : 'Không tải được hồ sơ'}
          explain="Lượt gọi tới máy chủ nội dung đã thất bại. Thử tải lại sau ít phút."
          action={{ label: 'Về trang Đội ngũ', href: '/team' }}
          className="my-10"
        />
      </Layout>
    );
  if (!person)
    return (
      <Layout active="/team">
        <Seo title="Không tìm thấy hồ sơ" path={`/people/${username}`} noindex />
        <EmptyState
          icon="users"
          title="Không tìm thấy hồ sơ"
          explain="Hồ sơ này không tồn tại hoặc chủ hồ sơ không công khai."
          action={{ label: 'Về trang Đội ngũ', href: '/team' }}
          className="my-10"
        />
      </Layout>
    );
  const apps = contributedApps(person.repos ?? []);
  return (
    <Layout active="/team">
      <Seo
        title={person.displayName}
        path={`/people/${username}`}
        description={person.bio || undefined}
        noindex={!person.bio}
      />
      <div className="mx-auto max-w-2xl py-10">
        <Card>
          <div className="flex items-start gap-4">
            <Avatar name={person.username} size={64} />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold text-fg">{person.displayName}</h1>
              <p className="text-sm text-fg-muted">@{person.username}</p>
            </div>
          </div>
          <p className="mt-4 whitespace-pre-line break-words text-sm text-fg-secondary">
            {person.bio || 'Chưa có giới thiệu.'}
          </p>
          {(person.github || person.website) && (
            <ul className="mt-4 flex flex-wrap gap-4 text-sm">
              {person.github && (
                <li>
                  <a
                    className="text-link underline"
                    href={`https://github.com/${encodeURIComponent(person.github)}`}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                  >
                    GitHub: {person.github}
                  </a>
                </li>
              )}
              {person.website && (
                <li>
                  <a
                    className="text-link underline"
                    href={person.website}
                    rel="noopener noreferrer nofollow ugc"
                    target="_blank"
                  >
                    Trang web
                  </a>
                </li>
              )}
            </ul>
          )}
          {apps.length > 0 && (
            <section aria-labelledby="ung-dung-dong-gop" className="mt-6">
              <h2 id="ung-dung-dong-gop" className="text-sm font-semibold text-fg">
                Ứng dụng đã đóng góp
              </h2>
              <ul className="mt-2 space-y-1 text-sm text-fg-secondary">
                {apps.map((a) => (
                  <li key={a.id}>
                    {a.website ? (
                      <a
                        className="text-link underline"
                        href={a.website}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {a.name}
                      </a>
                    ) : (
                      a.name
                    )}
                    {a.upstream && (
                      <span className="text-fg-muted"> - qua dự án gốc {a.upstream}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </Card>
        <p className="mt-6 text-sm">
          <a className="text-link underline" href="/team">
            Tất cả người đóng góp
          </a>
        </p>
      </div>
    </Layout>
  );
}

export async function getStaticPaths() {
  return { paths: [], fallback: 'blocking' };
}

export async function getStaticProps({ params }: GetStaticPropsContext) {
  const username = routeParam(params, 'username');
  const r = await api.person(username);
  keepStaleOnFailure(r.failed, '/people/[username]');
  if (!r.failed && !r.data)
    return { notFound: true as const, revalidate: REVALIDATE_PERSON_SECONDS };
  return {
    revalidate: REVALIDATE_PERSON_SECONDS,
    props: { person: r.data, failed: r.failed, username },
  };
}
