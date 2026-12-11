import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/router';
import { useSession } from '../../../lib/session';
import { MAIN_URL, Button, Card, Icon } from '@tsumind/ui';
import { WorkspaceLayout } from '../../../components/WorkspaceLayout';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { DataTable, type Column } from '../../../components/ui/DataTable';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { FilterSelect, SearchInput, Toolbar } from '../../../components/ui/Toolbar';
import { formatDateTimeVN } from '../../../../frontend-main/lib/format';
import { useLoader } from '../../../../frontend-main/lib/useLoader';
import { useUrlPaging, useUrlPagingSync } from '../../../../frontend-main/lib/useUrlPaging';
import {
  POST_STATUSES,
  STATUS_BADGE_TONE,
  STATUS_LABEL,
  type PostStatus,
} from '../../../lib/postStatus';

export { getServerSideProps } from '../../../lib/ssr';

/**
 * `/studio/posts` - bảng bài viết của tác giả (TDD 8.3, ED-02, IA-04; bảng CON1-d4). MỘT danh sách mỗi URL, lọc
 * theo trạng thái (kèm số đếm), tìm theo chữ, sắp xếp - tất cả sống trên URL (`status`, `q`, `sort`, `page`,
 * `page_size`) để liên kết chia sẻ mở đúng chỗ. Máy chủ lọc (`postListFilter`).
 *
 * Màn 390 px: cột phụ ẩn, ngày + lượt xem gói dưới tiêu đề; bảng cuộn ngang trong khung riêng, trang không cuộn.
 */
type Row = {
  id: string;
  slug: string;
  title: string;
  status: PostStatus;
  tags: string[];
  publishedAt: string | null;
  updatedAt: string;
  views?: number;
};

const SORTS: { id: string; label: string }[] = [
  { id: 'newest', label: 'Sửa gần nhất' },
  { id: 'oldest', label: 'Sửa lâu nhất' },
  { id: 'created', label: 'Tạo gần nhất' },
  { id: 'published', label: 'Ngày đăng' },
  { id: 'title', label: 'Tiêu đề A-Z' },
];

const asStatus = (v: unknown): PostStatus | '' =>
  POST_STATUSES.includes(v as PostStatus) ? (v as PostStatus) : '';
const asSort = (v: unknown): string => (SORTS.some((s) => s.id === v) ? String(v) : 'newest');
const num = (n: number) => n.toLocaleString('vi-VN');
const when = (p: Row) =>
  p.status === 'SCHEDULED' && p.publishedAt
    ? `Hẹn ${formatDateTimeVN(p.publishedAt)}`
    : `Sửa ${formatDateTimeVN(p.updatedAt)}`;

export default function StudioPosts() {
  const router = useRouter();
  const { data: session } = useSession();
  const paging = useUrlPaging('studio-posts');
  const { page, setPage, pageSize, setPageSize, meta } = paging;

  // Bộ lọc nhận từ URL MỘT lần khi router sẵn sàng (cùng lý do với useUrlPaging): chỉnh trong render theo
  // `router.isReady`, không trong effect.
  const [adopted, setAdopted] = useState(false);
  const [status, setStatus] = useState<PostStatus | ''>('');
  const [sort, setSort] = useState('newest');
  const [q, setQ] = useState('');
  if (router.isReady && !adopted) {
    setAdopted(true);
    setStatus(asStatus(router.query.status));
    setSort(asSort(router.query.sort));
    setQ(typeof router.query.q === 'string' ? router.query.q.trim().slice(0, 200) : '');
  }
  useUrlPagingSync([paging], {
    status,
    q,
    sort: sort === 'newest' ? '' : sort,
  });

  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<PostStatus, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [denied, setDenied] = useState(false);
  // Lỗi tải - KHÁC "chưa có bài nào" (DATA_TABLE.md mục 9).
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [removing, setRemoving] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // Tăng để nạp lại (sau khi xoá, bấm "Thử lại") - nằm trong deps của `load`.
  const [nonce, setNonce] = useState(0);
  const reload = () => setNonce((n) => n + 1);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!paging.ready || !adopted) return;
      setLoading(true);
      setError(null);
      const qs = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
        sort,
      });
      if (status) qs.set('status', status);
      if (q) qs.set('q', q);
      const res = await fetch(`/api/content/author/posts?${qs}`, { signal }).catch(() => null);
      if (signal?.aborted) return;
      setLoading(false);
      if (res?.status === 403) return setDenied(true);
      if (!res?.ok) return setError({ code: res?.status });
      const body = (await res.json().catch(() => ({}))) as {
        data?: Row[];
        meta?: typeof meta;
        counts?: Record<PostStatus, number>;
      };
      if (signal?.aborted) return;
      setLoaded(true);
      setRows(Array.isArray(body.data) ? body.data : []);
      if (body.counts) setCounts(body.counts);
      if (body.meta) paging.setMeta(body.meta);
    },
    // `paging` là object mới mỗi lần dựng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, pageSize, paging.ready, adopted, status, q, sort, nonce]
  );
  useLoader(load, !!session);

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    const res = await fetch(`/api/content/author/posts/${encodeURIComponent(removing.slug)}`, {
      method: 'DELETE',
    }).catch(() => null);
    setBusy(false);
    setNote(res?.ok ? `Đã xoá "${removing.title}".` : 'Xoá không được - thử lại sau.');
    setRemoving(null);
    reload();
  };

  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : null;
  const countOf = (n: number | null | undefined) => (n == null ? '' : ` (${num(n)})`);

  const columns: Column<Row>[] = [
    {
      key: 'title',
      header: 'Bài viết',
      className: 'min-w-56',
      cell: (p) => (
        <div className="py-1">
          <a
            href={`/studio/posts/${encodeURIComponent(p.slug)}`}
            className="break-words font-medium text-fg hover:text-link"
          >
            {p.title || '(chưa có tiêu đề)'}
          </a>
          <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-fg-muted">
            <span className="md:hidden">{when(p)}</span>
            {p.tags.slice(0, 3).map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (p) => (
        <StatusBadge tone={STATUS_BADGE_TONE[p.status]}>{STATUS_LABEL[p.status].text}</StatusBadge>
      ),
    },
    {
      key: 'when',
      header: 'Cập nhật',
      hideBelow: 'md',
      className: 'whitespace-nowrap text-xs text-fg-muted',
      cell: when,
    },
    {
      key: 'views',
      header: 'Lượt xem',
      hideBelow: 'lg',
      align: 'right',
      className: 'font-mono text-xs text-fg-muted',
      cell: (p) => (typeof p.views === 'number' ? num(p.views) : '-'),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      align: 'right',
      cell: (p) => {
        const href = `/studio/posts/${encodeURIComponent(p.slug)}`;
        return (
          <div className="flex justify-end gap-1">
            <Button size="sm" variant="ghost" as="a" href={href} aria-label={`Sửa bài ${p.title}`}>
              <Icon name="edit" />
            </Button>
            {p.status === 'PUBLISHED' && (
              <Button
                size="sm"
                variant="ghost"
                as="a"
                href={`${MAIN_URL}/blog/${encodeURIComponent(p.slug)}`}
                aria-label={`Xem bài ${p.title} trên blog`}
              >
                <Icon name="eye" />
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              as="a"
              href={`${href}/history`}
              aria-label={`Lịch sử bài ${p.title}`}
            >
              <Icon name="clock" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setRemoving(p)}
              aria-label={`Xoá bài ${p.title}`}
            >
              <Icon name="trash" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <WorkspaceLayout
      section="posts"
      title="Bài viết"
      path="/studio/posts"
      denied={denied}
      actions={
        <Button as="a" href="/studio/posts/new" size="sm">
          <Icon name="plus" />
          Viết bài
        </Button>
      }
    >
      {note && (
        <Card className="mb-4 p-4 text-sm text-fg-secondary" role="status">
          {note}
        </Card>
      )}

      <DataTable
        label="Bài viết của tôi"
        noun="bài viết"
        columns={columns}
        rows={rows}
        rowKey={(p) => p.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={reload}
        filtered={Boolean(q || status)}
        onClearFilters={() => {
          setQ('');
          setStatus('');
          setPage(1);
        }}
        empty={{
          title: 'Bạn chưa có bài nào',
          explain: 'Bài mới bắt đầu là bản nháp - chỉ bạn thấy cho tới khi gửi duyệt.',
          action: (
            <Button as="a" href="/studio/posts/new" size="sm">
              <Icon name="plus" />
              Viết bài
            </Button>
          ),
        }}
        toolbar={
          <Toolbar>
            <SearchInput
              label="Tìm bài viết"
              placeholder="Tìm theo tiêu đề hoặc nội dung…"
              value={q}
              onSearch={(v) => {
                setQ(v);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Trạng thái"
              value={status}
              onChange={(v) => {
                setStatus(asStatus(v));
                setPage(1);
              }}
              options={[
                { value: '', label: `Tất cả${countOf(total)}` },
                ...POST_STATUSES.map((s) => ({
                  value: s,
                  label: `${STATUS_LABEL[s].text}${countOf(counts?.[s])}`,
                })),
              ]}
            />
            <FilterSelect
              label="Sắp xếp"
              value={sort}
              onChange={(v) => {
                setSort(asSort(v));
                setPage(1);
              }}
              options={SORTS.map((s) => ({ value: s.id, label: s.label }))}
            />
          </Toolbar>
        }
        footer={{
          meta,
          pageSize,
          onPageSize: (size, nextPage) => {
            setPageSize(size);
            setPage(nextPage);
          },
          onPage: setPage,
        }}
      />

      <ConfirmDialog
        open={!!removing}
        title="Xoá bài viết?"
        confirmLabel={busy ? 'Đang xoá…' : 'Xoá bài'}
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      >
        Bài <strong className="text-fg">{removing?.title}</strong> sẽ bị gỡ khỏi Studio và trang
        công khai (trang đã lưu đệm có thể còn tới 5 phút).
      </ConfirmDialog>
    </WorkspaceLayout>
  );
}
