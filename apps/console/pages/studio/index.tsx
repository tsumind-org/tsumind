import React, { useCallback, useState } from 'react';
import { useSession } from '../../lib/session';
import { Button, Card, Icon, Badge, EmptyState, type IconName } from '@tsumind/ui';
import { StatCard } from '../../components/ui/Panel';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { formatDateTimeVN } from '../../../frontend-main/lib/format';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import { STATUS_LABEL, type PostStatus } from '../../lib/postStatus';

export { getServerSideProps } from '../../lib/ssr';

/**
 * `/studio` - Tổng quan cá nhân (TDD 8.2, ED-02). Thay trang `/author` cũ: KHÔNG
 * còn form "Viết bài mới" 13 ô ở đây - MỘT lối tạo bài là nút "+ Viết bài" →
 * `/studio/posts/new` (F-04, F-05).
 *
 * Một lời gọi duy nhất: `/api/author/posts` trả kèm `counts` (theo trạng thái,
 * trên MỌI bài của tác giả) và `views` (tổng lượt xem) bất kể bộ lọc - nên lọc
 * `status=DRAFT` lấy luôn danh sách "Tiếp tục viết".
 */
type Card3 = { id: string; slug: string; title: string; status: PostStatus; updatedAt: string };
type Overview = {
  counts: Record<PostStatus, number>;
  views: { total: number; last30: number; windowDays: number } | null;
  drafts: Card3[];
};

const num = (n: number) => n.toLocaleString('vi-VN');

const STATS: { key: PostStatus; label: string; icon: IconName }[] = [
  { key: 'DRAFT', label: 'Nháp của tôi', icon: 'edit' },
  { key: 'PENDING', label: 'Chờ duyệt', icon: 'clock' },
  { key: 'SCHEDULED', label: 'Hẹn giờ', icon: 'calendar' },
  { key: 'PUBLISHED', label: 'Đã công bố', icon: 'check-circle' },
];

export default function StudioOverview() {
  const { data: session } = useSession();
  const [data, setData] = useState<Overview | null>(null);
  const [denied, setDenied] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const res = await fetch('/api/content/author/posts?status=DRAFT&page=1&page_size=10', {
      signal,
    }).catch(() => null);
    if (signal?.aborted) return;
    if (res?.status === 403) return setDenied(true);
    if (!res?.ok) return setFailed(true);
    const body = (await res.json()) as {
      data?: Card3[];
      counts?: Record<PostStatus, number>;
      views?: Overview['views'];
    };
    if (signal?.aborted) return;
    setData({
      counts: body.counts ?? ({} as Record<PostStatus, number>),
      views: body.views ?? null,
      drafts: (body.data ?? []).slice(0, 3),
    });
  }, []);
  useLoader(load, !!session);

  return (
    <WorkspaceLayout
      section="overview"
      title="Tổng quan"
      path="/studio"
      denied={denied}
      actions={
        <Button as="a" href="/studio/posts/new" size="sm">
          <Icon name="plus" />
          Viết bài
        </Button>
      }
    >
      {failed && (
        <EmptyState
          kind="failed"
          title="Không tải được số liệu"
          explain="Máy chủ nội dung không trả lời. Thử tải lại trang sau ít phút."
        />
      )}

      <section aria-label="Số liệu" className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {STATS.map((s) => (
          <StatCard
            key={s.key}
            label={s.label}
            icon={s.icon}
            href={`/studio/posts?status=${s.key}`}
            value={data ? (data.counts[s.key] ?? 0) : failed ? null : '…'}
          />
        ))}
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            label={`Lượt xem ${data?.views?.windowDays ?? 30} ngày`}
            icon="eye"
            value={data?.views ? data.views.last30 : failed || data ? null : '…'}
            hint={data?.views ? `Tổng ${num(data.views.total)}` : undefined}
          />
        </div>
      </section>

      <section aria-labelledby="tiep-tuc">
        <div className="flex items-center justify-between mb-3">
          <h2 id="tiep-tuc" className="font-semibold text-fg">
            Tiếp tục viết
          </h2>
          <a href="/studio/posts?status=DRAFT" className="text-sm text-link hover:underline">
            Mọi bản nháp
          </a>
        </div>
        {data && data.drafts.length === 0 && (
          <EmptyState
            icon="edit"
            title="Chưa có bản nháp nào"
            explain="Bài mới luôn bắt đầu là bản nháp - chỉ bạn thấy cho tới khi gửi duyệt."
            action={{ label: 'Viết bài đầu tiên', href: '/studio/posts/new' }}
          />
        )}
        <div className="grid gap-2">
          {data?.drafts.map((p) => (
            <Card key={p.id} className="p-0">
              <a
                href={`/studio/posts/${encodeURIComponent(p.slug)}`}
                className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-hovered rounded-lg"
              >
                <span className="min-w-0 font-medium text-fg truncate">
                  {p.title || '(chưa có tiêu đề)'}
                </span>
                <span className="flex items-center gap-2 text-xs text-fg-muted">
                  <Badge tone={STATUS_LABEL[p.status].tone}>{STATUS_LABEL[p.status].text}</Badge>
                  Sửa {formatDateTimeVN(p.updatedAt)}
                </span>
              </a>
            </Card>
          ))}
        </div>
      </section>
    </WorkspaceLayout>
  );
}
