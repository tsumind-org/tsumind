import React from 'react';
import { useRecoverBuildPlaceholder } from '../lib/useRecoverBuildPlaceholder';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { Layout, Card, Avatar, EmptyState } from '@tsumind/ui';
import { api } from '../lib/api';
import { keepStaleOnFailure } from '../lib/isr';
import type { PublicProfile } from '../lib/types';

type TeamProps = { people: PublicProfile[]; failed: boolean };

export default function Team({ people, failed }: TeamProps) {
  const retrying = useRecoverBuildPlaceholder(failed);
  return (
    <Layout active="/team" bare>
      <Seo
        title="Người đóng góp"
        path="/team"
        description="Tác giả và người đóng góp mã cho các ứng dụng TsuMIND (kể cả qua dự án gốc của ứng dụng fork), tự bật hồ sơ công khai."
        noindex={people.length === 0}
      />
      <PageHeader
        eyebrow="Đội ngũ"
        title="Người đóng góp"
        description="Tác giả và người đóng góp mã, kể cả người đóng góp dự án gốc của ứng dụng fork (ghi rõ ở từng hồ sơ). Chỉ hiện những người tự bật hồ sơ công khai."
      />
      <div className="max-w-6xl mx-auto px-4 py-10">
        {failed ? (
          <EmptyState
            kind="failed"
            icon="warning"
            title={retrying ? 'Đang cập nhật nội dung…' : 'Không tải được danh sách'}
            explain="Lượt gọi tới máy chủ nội dung đã thất bại. Thử tải lại sau ít phút."
          />
        ) : people.length === 0 ? (
          <EmptyState
            icon="users"
            title="Chưa có hồ sơ công khai"
            explain="Khi người đóng góp bật hồ sơ công khai, họ sẽ xuất hiện ở đây."
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((p) => (
              <li key={p.username}>
                <a href={`/people/${encodeURIComponent(p.username)}`} className="block h-full">
                  <Card className="h-full">
                    <div className="flex items-start gap-3">
                      <Avatar name={p.username} size={48} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-fg">{p.displayName}</p>
                        <p className="text-xs text-fg-muted">@{p.username}</p>
                        {p.bio && (
                          <p className="mt-2 line-clamp-3 break-words text-sm text-fg-secondary">
                            {p.bio}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}

export async function getStaticProps() {
  const r = await api.people();
  const revalidate = keepStaleOnFailure(r.failed, '/team');
  return { revalidate, props: { people: r.data, failed: r.failed } };
}
