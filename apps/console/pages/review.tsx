import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/router';
import { useSession } from '../lib/session';
import { AccessDenied } from '../components/AccessDenied';
import { Badge, Button, Card, Modal, type BadgeTone } from '@tsumind/ui';
import type { PageMeta } from '@tsumind/types';
import { Layout } from '../components/Layout';
import Seo from '../components/Seo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DataTable, type Column } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FilterSelect, SearchInput, Toolbar } from '../components/ui/Toolbar';
import {
  REVIEW_DEFAULT,
  reviewFilterFromQuery,
  reviewFilterToQuery,
  type ReviewFilter,
} from '../lib/contentFilters';
import { POST_STATUSES, STATUS_BADGE_TONE, STATUS_LABEL, type PostStatus } from '../lib/postStatus';
import { MfaRequiredNotice } from '../../frontend-main/components/MfaRequiredNotice';
import { formatDateTimeVN } from '../../frontend-main/lib/format';
import { isMfaRequired } from '../../frontend-main/lib/mfa';
import { renderMarkdown } from '../../frontend-main/lib/md';
import { useLoader } from '../../frontend-main/lib/useLoader';
import { useUrlPaging, useUrlPagingSync } from '../../frontend-main/lib/useUrlPaging';

export { getServerSideProps } from '../lib/ssr';

/**
 * Hàng chờ duyệt (P2.3, MODERATOR+; bảng CON1-d4): bài mọi tác giả, mặc định PENDING cũ nhất trước. Duyệt / trả
 * về (BẮT BUỘC lý do - tác giả đọc ở trang soạn) / lưu trữ / ghim. Trạng thái + từ khoá sống trên URL. Quyền do
 * content-service quyết (`requireModerator`, đọc vai trò từ DB + ép 2FA); trang chỉ hiện phản hồi.
 */
type Row = {
  id: string;
  slug: string;
  title: string;
  contentMd: string;
  status: PostStatus;
  pinned: boolean;
  updatedAt: string;
  author: { displayName?: string | null; username?: string | null } | null;
};

type Dialog = { kind: 'preview' | 'reject' | 'archive'; row: Row } | null;

const authorName = (r: Row) => r.author?.displayName || r.author?.username || 'Không rõ tác giả';

export default function ReviewQueue() {
  const { status: auth } = useSession();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Partial<Record<PostStatus, number>>>({});
  const [filter, setFilter] = useState<ReviewFilter>(REVIEW_DEFAULT);
  const [access, setAccess] = useState<'ok' | 'denied' | 'expired' | 'mfa'>('ok');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  // Lỗi tải hàng chờ - KHÁC "không có bài nào" (DATA_TABLE.md mục 9).
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [notice, setNotice] = useState<{ tone: BadgeTone; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');

  const paging = useUrlPaging('admin-review');
  const { page, setPage, pageSize, setPageSize, meta } = paging;
  // Nhận bộ lọc TỪ URL một lần khi router sẵn sàng, ngay trong render - lượt ghi ngược không thấy bộ lọc rỗng.
  const [adopted, setAdopted] = useState(false);
  if (router.isReady && !adopted) {
    setAdopted(true);
    setFilter(reviewFilterFromQuery(router.query));
  }
  useUrlPagingSync([paging], adopted ? reviewFilterToQuery(filter) : undefined);
  const applyFilter = (next: ReviewFilter) => {
    setFilter(next);
    setPage(1);
  };

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!paging.ready || !adopted || access === 'mfa') return;
      setLoading(true);
      setError(null);
      const qs = new URLSearchParams({
        status: filter.status,
        page: String(page),
        page_size: String(pageSize),
      });
      if (filter.q) qs.set('q', filter.q);
      const r = await fetch(`/api/content/admin/posts?${qs}`, { signal }).catch(() => null);
      if (signal?.aborted) return;
      setLoading(false);
      if (!r) return setError({});
      const body = await r.json().catch(() => ({}));
      if (signal?.aborted) return;
      if (isMfaRequired(r.status, body)) return setAccess('mfa');
      if (r.status === 401 || r.status === 403)
        return setAccess(r.status === 401 ? 'expired' : 'denied');
      if (!r.ok) return setError({ code: r.status });
      setAccess('ok');
      setLoaded(true);
      setRows(Array.isArray(body.data) ? (body.data as Row[]) : []);
      setCounts(body.counts || {});
      if (body.meta) paging.setMeta(body.meta as PageMeta);
    },
    // `paging` cố ý không nằm trong deps: object mới mỗi lần dựng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, page, pageSize, paging.ready, adopted, access]
  );
  useLoader(load, auth === 'authenticated');

  const act = async (row: Row, action: 'approve' | 'reject' | 'archive', reason?: string) => {
    setBusy(row.id);
    const r = await fetch(`/api/content/admin/posts/${row.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, note: reason ?? null }),
    }).catch(() => null);
    const body = (await r?.json().catch(() => ({}))) as Partial<Row> & { error?: string };
    setBusy(null);
    setDialog(null);
    setNotice(
      r?.ok && body.status
        ? { tone: 'success', text: `"${row.title}": ${STATUS_LABEL[body.status].text}.` }
        : { tone: 'danger', text: String(body?.error || 'Không thực hiện được - thử lại sau.') }
    );
    load();
  };

  const pin = async (row: Row) => {
    setBusy(row.id);
    const r = await fetch(`/api/content/admin/posts/${row.id}/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: !row.pinned }),
    }).catch(() => null);
    setBusy(null);
    setNotice(
      r?.ok
        ? { tone: 'success', text: `"${row.title}": ${row.pinned ? 'đã bỏ ghim' : 'đã ghim'}.` }
        : { tone: 'danger', text: 'Chỉ ghim được bài đang công khai.' }
    );
    load();
  };

  const openReject = (row: Row) => {
    setNote('');
    setNoteError('');
    setDialog({ kind: 'reject', row });
  };

  const submitReject = () => {
    if (!dialog) return;
    if (!note.trim()) return setNoteError('Cần ghi lý do để tác giả biết sửa gì.');
    act(dialog.row, 'reject', note.trim());
  };

  const shell = (children: React.ReactNode) => (
    <Layout>
      <Seo title="Duyệt bài" path="/review" noindex />
      {children}
    </Layout>
  );

  if (access === 'mfa') return shell(<MfaRequiredNotice />);
  if (access === 'expired' || access === 'denied')
    return shell(
      <AccessDenied
        expired={access === 'expired'}
        need="Trang này dành cho người kiểm duyệt (MODERATOR trở lên)."
      />
    );

  const actions = (r: Row, inDialog = false) => (
    <>
      {!inDialog && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setDialog({ kind: 'preview', row: r })}
          aria-label={`Xem bài ${r.title}`}
        >
          Xem
        </Button>
      )}
      {r.status === 'PENDING' && (
        <>
          <Button size="sm" disabled={busy === r.id} onClick={() => act(r, 'approve')}>
            Duyệt
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openReject(r)}>
            Trả về
          </Button>
        </>
      )}
      {(r.status === 'PUBLISHED' || r.status === 'SCHEDULED') && (
        <>
          <Button size="sm" variant="secondary" disabled={busy === r.id} onClick={() => pin(r)}>
            {r.pinned ? 'Bỏ ghim' : 'Ghim'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDialog({ kind: 'archive', row: r })}>
            Lưu trữ
          </Button>
        </>
      )}
    </>
  );

  const columns: Column<Row>[] = [
    {
      key: 'title',
      header: 'Bài viết',
      className: 'min-w-56',
      cell: (r) => (
        <div className="py-1">
          <button
            type="button"
            className="text-left font-medium text-fg hover:text-link"
            onClick={() => setDialog({ kind: 'preview', row: r })}
          >
            {r.title || '(chưa có tiêu đề)'}
          </button>
          <div className="max-w-md truncate font-mono text-xs text-fg-muted">{r.slug}</div>
          {/* Màn hẹp: cột tác giả/thời điểm ẩn - gói gọn dưới tiêu đề. */}
          <div className="text-xs text-fg-muted md:hidden">
            {authorName(r)} · {formatDateTimeVN(r.updatedAt)}
          </div>
        </div>
      ),
    },
    {
      key: 'author',
      header: 'Tác giả',
      hideBelow: 'md',
      className: 'text-fg-secondary',
      cell: (r) => authorName(r),
    },
    {
      key: 'updatedAt',
      header: 'Cập nhật',
      hideBelow: 'md',
      className: 'whitespace-nowrap text-xs text-fg-muted',
      cell: (r) => formatDateTimeVN(r.updatedAt),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge tone={STATUS_BADGE_TONE[r.status]}>
            {STATUS_LABEL[r.status].text}
          </StatusBadge>
          {r.pinned && <Badge tone="brand">Đã ghim</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      align: 'right',
      cell: (r) => <div className="flex flex-wrap justify-end gap-1">{actions(r)}</div>,
    },
  ];

  const filtered = filter.status !== REVIEW_DEFAULT.status || Boolean(filter.q);

  return shell(
    <>
      <PageHeader
        eyebrow="Nội dung"
        title="Duyệt bài"
        description="Bài của mọi tác giả. Hàng chờ xếp bài gửi lâu nhất lên trước; trả bài về cần ghi lý do - tác giả đọc thấy ở trang soạn."
        actions={
          <Button variant="secondary" size="sm" onClick={() => load()}>
            Làm mới
          </Button>
        }
      />

      {notice && (
        <Card className="mb-4 flex items-start justify-between gap-3 p-4 text-sm" role="status">
          <span>
            <Badge tone={notice.tone}>{notice.tone === 'success' ? 'Xong' : 'Chú ý'}</Badge>{' '}
            <span className="text-fg-secondary">{notice.text}</span>
          </span>
          <button
            type="button"
            className="text-fg-muted hover:text-fg"
            onClick={() => setNotice(null)}
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </Card>
      )}

      <DataTable
        label="Hàng chờ duyệt bài"
        noun="bài"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={() => load()}
        filtered={filtered}
        onClearFilters={() => applyFilter(REVIEW_DEFAULT)}
        empty={{
          title: 'Hàng chờ trống',
          explain: 'Không có bài nào đang chờ duyệt. Bài tác giả gửi duyệt sẽ hiện ở đây.',
        }}
        toolbar={
          <Toolbar>
            <SearchInput
              label="Tìm bài theo tiêu đề hoặc nội dung"
              placeholder="Tìm theo tiêu đề, nội dung…"
              value={filter.q}
              onSearch={(q) => applyFilter({ ...filter, q })}
            />
            <FilterSelect
              label="Trạng thái"
              value={filter.status}
              onChange={(s) => applyFilter({ ...filter, status: s as PostStatus })}
              options={POST_STATUSES.map((s) => ({
                value: s,
                label: `${STATUS_LABEL[s].text} (${counts[s] ?? 0})`,
              }))}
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

      <Modal
        open={dialog?.kind === 'preview'}
        onClose={() => setDialog(null)}
        title={dialog?.row.title || 'Xem bài'}
      >
        {dialog?.kind === 'preview' && (
          <>
            <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
              <StatusBadge tone={STATUS_BADGE_TONE[dialog.row.status]}>
                {STATUS_LABEL[dialog.row.status].text}
              </StatusBadge>
              {authorName(dialog.row)} · cập nhật {formatDateTimeVN(dialog.row.updatedAt)}
            </p>
            <div
              className="prose-tsu mt-3 max-h-[60vh] overflow-y-auto border-t border-line pt-3"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(dialog.row.contentMd || '') }}
            />
            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              {actions(dialog.row, true)}
            </div>
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={dialog?.kind === 'reject'}
        title={`Trả bài "${dialog?.row.title ?? ''}" về cho tác giả?`}
        confirmLabel={busy ? 'Đang gửi…' : 'Trả về'}
        busy={Boolean(busy)}
        onConfirm={submitReject}
        onCancel={() => setDialog(null)}
      >
        <label htmlFor="review-note" className="block font-medium text-fg-secondary">
          Lý do (bắt buộc - tác giả đọc thấy ở trang soạn)
        </label>
        <textarea
          id="review-note"
          rows={4}
          value={note}
          maxLength={2000}
          onChange={(e) => {
            setNote(e.target.value);
            setNoteError('');
          }}
          aria-invalid={Boolean(noteError) || undefined}
          aria-describedby={noteError ? 'review-note-error' : undefined}
          className="mt-1.5 w-full rounded-md border border-line-control bg-base px-3 py-2 text-sm text-fg outline-hidden focus:border-primary"
        />
        {noteError && (
          <p id="review-note-error" className="mt-1 text-danger-ink">
            {noteError}
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog?.kind === 'archive'}
        title={`Lưu trữ "${dialog?.row.title ?? ''}"?`}
        confirmLabel={busy ? 'Đang lưu trữ…' : 'Lưu trữ'}
        busy={Boolean(busy)}
        onConfirm={() => dialog && act(dialog.row, 'archive')}
        onCancel={() => setDialog(null)}
      >
        Bài rời trang công khai và chuyển sang trạng thái Lưu trữ; tác giả vẫn thấy bài trong
        Studio.
      </ConfirmDialog>
    </>
  );
}
