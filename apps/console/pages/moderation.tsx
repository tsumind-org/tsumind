import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/router';
import { AccessDenied } from '../components/AccessDenied';
import { useSession } from '../lib/session';
import { Badge, Button, Card, MAIN_URL, Modal, type BadgeTone } from '@tsumind/ui';
import type { PageMeta } from '@tsumind/types';
import { Layout } from '../components/Layout';
import Seo from '../components/Seo';
import { DataTable, type Column } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FilterSelect, SearchInput, Toolbar } from '../components/ui/Toolbar';
import {
  REPORT_DEFAULT,
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_TARGETS,
  REASON_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  TARGET_LABEL,
  isClosed,
  reportFilterFromQuery,
  reportFilterToQuery,
  targetPath,
  type ReportFilter,
  type ReportReason,
  type ReportStatus,
  type ReportTarget,
} from '../lib/reportFilters';
import { MfaRequiredNotice } from '../../frontend-main/components/MfaRequiredNotice';
import { formatDateTimeVN } from '../../frontend-main/lib/format';
import { isMfaRequired } from '../../frontend-main/lib/mfa';
import { useLoader } from '../../frontend-main/lib/useLoader';
import { useUrlPaging, useUrlPagingSync } from '../../frontend-main/lib/useUrlPaging';

export { getServerSideProps } from '../lib/ssr';

/**
 * Báo cáo nội dung (Phase BCND, ADR-0009; MODERATOR+): hàng chờ báo cáo do người đọc gửi. Trạng thái, lý do, loại
 * đích và từ khoá sống trên URL. Mặc định MỚI. Đóng báo cáo (Đã xử lý / Bác bỏ) BẮT BUỘC ghi chú; mỗi lần đổi
 * trạng thái ghi một sự kiện (hiện ở lịch sử). Quyền do content-service quyết (`requireModerator`).
 */
type Row = {
  id: string;
  code: string;
  targetType: ReportTarget;
  targetSlug: string;
  targetTitle: string;
  reason: ReportReason;
  status: ReportStatus;
  detail: string;
  evidenceUrl: string | null;
  contactEmail: string | null;
  resolution: string | null;
  createdAt: string;
};

type EventRow = {
  id: string;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus;
  actorName: string | null;
  note: string | null;
  createdAt: string;
};

type Dialog = { row: Row; events: EventRow[] | null } | null;

export default function ModerationReports() {
  const { status: auth } = useSession();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Partial<Record<ReportStatus, number>>>({});
  const [filter, setFilter] = useState<ReportFilter>(REPORT_DEFAULT);
  const [access, setAccess] = useState<'ok' | 'denied' | 'expired' | 'mfa'>('ok');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [notice, setNotice] = useState<{ tone: BadgeTone; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');

  const paging = useUrlPaging('admin-reports');
  const { page, setPage, pageSize, setPageSize, meta } = paging;
  const [adopted, setAdopted] = useState(false);
  if (router.isReady && !adopted) {
    setAdopted(true);
    setFilter(reportFilterFromQuery(router.query));
  }
  useUrlPagingSync([paging], adopted ? reportFilterToQuery(filter) : undefined);
  const applyFilter = (next: ReportFilter) => {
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
      if (filter.reason) qs.set('reason', filter.reason);
      if (filter.targetType) qs.set('targetType', filter.targetType);
      if (filter.q) qs.set('q', filter.q);
      const r = await fetch(`/api/content/admin/reports?${qs}`, { signal }).catch(() => null);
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

  const open = async (row: Row) => {
    setNote('');
    setNoteError('');
    setDialog({ row, events: null });
    const r = await fetch(`/api/content/admin/reports/${row.id}`).catch(() => null);
    const body = await r?.json().catch(() => ({}));
    setDialog((d) =>
      d && d.row.id === row.id
        ? { row: d.row, events: Array.isArray(body?.events) ? (body.events as EventRow[]) : [] }
        : d
    );
  };

  const move = async (row: Row, to: ReportStatus) => {
    if (isClosed(to) && note.trim().length < 3) {
      return setNoteError('Cần ghi chú khi đóng báo cáo (ít nhất 3 ký tự).');
    }
    setBusy(true);
    const r = await fetch(`/api/content/admin/reports/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: to, note: note.trim() || undefined }),
    }).catch(() => null);
    const body = (await r?.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    setNotice(
      r?.ok
        ? { tone: 'success', text: `Báo cáo ${row.code}: ${STATUS_LABEL[to].toLowerCase()}.` }
        : { tone: 'danger', text: String(body?.error || 'Không thực hiện được - thử lại sau.') }
    );
    if (r?.ok) {
      setDialog(null);
      load();
    }
  };

  const shell = (children: React.ReactNode) => (
    <Layout>
      <Seo title="Báo cáo nội dung" path="/moderation" noindex />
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

  const columns: Column<Row>[] = [
    {
      key: 'target',
      header: 'Nội dung bị báo cáo',
      className: 'min-w-56',
      cell: (r) => (
        <div className="py-1">
          <button
            type="button"
            className="text-left font-medium text-fg hover:text-link"
            onClick={() => open(r)}
          >
            {r.targetTitle || r.targetSlug}
          </button>
          <div className="max-w-md truncate font-mono text-xs text-fg-muted">
            {TARGET_LABEL[r.targetType]} · {r.targetSlug}
          </div>
          <div className="text-xs text-fg-muted md:hidden">
            {REASON_LABEL[r.reason]} · {formatDateTimeVN(r.createdAt)}
          </div>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Lý do',
      hideBelow: 'md',
      className: 'text-fg-secondary',
      cell: (r) => REASON_LABEL[r.reason],
    },
    {
      key: 'code',
      header: 'Mã',
      hideBelow: 'md',
      className: 'whitespace-nowrap font-mono text-xs text-fg-muted',
      cell: (r) => r.code,
    },
    {
      key: 'createdAt',
      header: 'Gửi lúc',
      hideBelow: 'md',
      className: 'whitespace-nowrap text-xs text-fg-muted',
      cell: (r) => formatDateTimeVN(r.createdAt),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (r) => <StatusBadge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</StatusBadge>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      align: 'right',
      cell: (r) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => open(r)}
          aria-label={`Xem báo cáo ${r.code}`}
        >
          Xem
        </Button>
      ),
    },
  ];

  const filtered =
    filter.status !== REPORT_DEFAULT.status ||
    Boolean(filter.q) ||
    Boolean(filter.reason) ||
    Boolean(filter.targetType);

  const d = dialog?.row;
  const targets = d ? REPORT_STATUSES.filter((s) => s !== d.status) : [];

  return shell(
    <>
      <PageHeader
        eyebrow="Nội dung"
        title="Báo cáo nội dung"
        description="Báo cáo do người đọc gửi từ bài viết, tài liệu, dự án và ứng dụng. Mặc định xếp báo cáo mới nhất lên trước; đóng báo cáo cần ghi chú và mọi thay đổi được lưu vào lịch sử."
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
        label="Báo cáo nội dung"
        noun="báo cáo"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={() => load()}
        filtered={filtered}
        onClearFilters={() => applyFilter(REPORT_DEFAULT)}
        empty={{
          title: 'Chưa có báo cáo',
          explain: 'Không có báo cáo nào khớp. Báo cáo người đọc gửi sẽ hiện ở đây.',
        }}
        toolbar={
          <Toolbar>
            <SearchInput
              label="Tìm báo cáo theo mã, tiêu đề hoặc mô tả"
              placeholder="Tìm theo mã, tiêu đề, mô tả…"
              value={filter.q}
              onSearch={(q) => applyFilter({ ...filter, q })}
            />
            <FilterSelect
              label="Trạng thái"
              value={filter.status}
              onChange={(s) => applyFilter({ ...filter, status: s as ReportStatus })}
              options={REPORT_STATUSES.map((s) => ({
                value: s,
                label: `${STATUS_LABEL[s]} (${counts[s] ?? 0})`,
              }))}
            />
            <FilterSelect
              label="Lý do"
              value={filter.reason}
              onChange={(v) => applyFilter({ ...filter, reason: v as ReportReason | '' })}
              options={[
                { value: '', label: 'Mọi lý do' },
                ...REPORT_REASONS.map((s) => ({ value: s, label: REASON_LABEL[s] })),
              ]}
            />
            <FilterSelect
              label="Loại nội dung"
              value={filter.targetType}
              onChange={(v) => applyFilter({ ...filter, targetType: v as ReportTarget | '' })}
              options={[
                { value: '', label: 'Mọi loại' },
                ...REPORT_TARGETS.map((s) => ({ value: s, label: TARGET_LABEL[s] })),
              ]}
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

      <Modal open={Boolean(d)} onClose={() => setDialog(null)} title={d ? `Báo cáo ${d.code}` : ''}>
        {d && (
          <div className="space-y-4">
            <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
              <StatusBadge tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</StatusBadge>
              {REASON_LABEL[d.reason]} · gửi {formatDateTimeVN(d.createdAt)}
            </p>
            <div>
              <p className="text-xs font-medium text-fg-muted">
                {TARGET_LABEL[d.targetType]} bị báo cáo
              </p>
              <p className="font-medium text-fg">{d.targetTitle}</p>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <a
                  className="text-link underline"
                  href={`${MAIN_URL}${targetPath(d.targetType, d.targetSlug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Mở trang công khai
                </a>
                {d.targetType === 'POST' && (
                  <a className="text-link underline" href="/review?status=PUBLISHED">
                    Gỡ/lưu trữ bài ở Duyệt bài
                  </a>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-fg-muted">Mô tả của người báo cáo</p>
              <p className="whitespace-pre-wrap text-fg-secondary">{d.detail}</p>
            </div>
            {d.evidenceUrl && (
              <p className="break-all text-sm">
                <span className="text-xs font-medium text-fg-muted">Bằng chứng: </span>
                {/* Liên kết do người ngoài nhập: không theo dõi, không tự xem trước. */}
                <a
                  className="text-link underline"
                  href={d.evidenceUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  {d.evidenceUrl}
                </a>
              </p>
            )}
            {d.contactEmail && (
              <p className="text-sm">
                <span className="text-xs font-medium text-fg-muted">Email liên hệ: </span>
                {d.contactEmail}
              </p>
            )}
            {d.resolution && (
              <p className="text-sm">
                <span className="text-xs font-medium text-fg-muted">Kết luận: </span>
                {d.resolution}
              </p>
            )}

            <section aria-labelledby="report-history">
              <h3 id="report-history" className="text-sm font-semibold text-fg">
                Lịch sử
              </h3>
              {dialog?.events === null ? (
                <p className="text-fg-muted">Đang tải…</p>
              ) : (
                <ul className="mt-1 space-y-1 text-xs text-fg-secondary">
                  {dialog?.events.map((e) => (
                    <li key={e.id}>
                      {formatDateTimeVN(e.createdAt)} · {e.actorName || 'Người đọc'}:{' '}
                      {e.fromStatus ? `${STATUS_LABEL[e.fromStatus]} → ` : ''}
                      {STATUS_LABEL[e.toStatus]}
                      {e.note ? ` - ${e.note}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div>
              <label htmlFor="report-note" className="block font-medium text-fg-secondary">
                Ghi chú (bắt buộc khi đóng báo cáo)
              </label>
              <textarea
                id="report-note"
                rows={3}
                value={note}
                maxLength={2000}
                onChange={(e) => {
                  setNote(e.target.value);
                  setNoteError('');
                }}
                aria-invalid={Boolean(noteError) || undefined}
                aria-describedby={noteError ? 'report-note-error' : undefined}
                className="mt-1.5 w-full rounded-md border border-line-control bg-base px-3 py-2 text-sm text-fg outline-hidden focus:border-primary"
              />
              {noteError && (
                <p id="report-note-error" className="mt-1 text-danger-ink">
                  {noteError}
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              {targets.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={s === 'DA_XU_LY' ? 'primary' : 'secondary'}
                  disabled={busy}
                  onClick={() => move(d, s)}
                >
                  {s === 'MOI' ? 'Mở lại' : STATUS_LABEL[s]}
                </Button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
