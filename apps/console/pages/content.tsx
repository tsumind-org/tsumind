import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Seo from '../components/Seo';
import { useSession } from '../lib/session';
import { MAIN_URL, Badge, Button, Card, type BadgeTone } from '@tsumind/ui';
import type { PageMeta } from '@tsumind/types';
import { Layout } from '../components/Layout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DataTable, type Column } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FilterSelect, Toolbar } from '../components/ui/Toolbar';
import {
  MODERATION_DEFAULT,
  moderationFilterFromQuery,
  moderationFilterToQuery,
  type ModerationFilter,
} from '../lib/contentFilters';
import { useUrlPaging, useUrlPagingSync } from '../../frontend-main/lib/useUrlPaging';
import { formatDateTimeVN } from '../../frontend-main/lib/format';
import { isMfaRequired } from '../../frontend-main/lib/mfa';
import { MfaRequiredNotice } from '../../frontend-main/components/MfaRequiredNotice';
import { useLoader } from '../../frontend-main/lib/useLoader';

export { getServerSideProps } from '../lib/ssr';

/**
 * Kiểm duyệt nội dung (bài viết, tài liệu) cho ADMIN; bảng CON1-d4.
 *
 * Lý do tồn tại: route của tác giả chỉ gỡ được bài CỦA CHÍNH MÌNH, nên hàng chục tài liệu trùng lặp do Toà soạn AI
 * (đã gỡ 29/10/2026) sinh ra không ai gỡ được qua giao diện. Bộ lọc "Toà soạn AI" đọc cột `authoredByAgentId` - một
 * dấu hiệu CHÍNH XÁC, không phải đoán theo tiêu đề.
 *
 * Chỉ ẩn (xoá mềm) và khôi phục; mọi thao tác ghi nhật ký quản trị ở máy chủ. Trang gác bằng UX; cổng thật là
 * requireAdmin() của content-service.
 */
type Kind = ModerationFilter['kind'];
type Row = {
  id: string;
  slug: string;
  title: string;
  createdAt: string;
  deletedAt: string | null;
  origin: 'agent' | 'human';
  contentLength: number;
};

const KIND_LABEL: Record<Kind, string> = { post: 'Bài viết', doc: 'Tài liệu' };

export default function AdminContent() {
  const { status } = useSession();
  const router = useRouter();
  const [filter, setFilter] = useState<ModerationFilter>(MODERATION_DEFAULT);
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  // Lỗi tải danh sách - KHÁC "không có mục nào" (DATA_TABLE.md mục 9).
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notice, setNotice] = useState<{ tone: BadgeTone; text: string } | null>(null);
  /// 403 MFA_REQUIRED ⇒ thay trang bằng hướng dẫn bật 2FA và thôi gọi API.
  const [mfaRequired, setMfaRequired] = useState(false);

  const paging = useUrlPaging('admin-content');
  const { page, setPage, pageSize, setPageSize, meta } = paging;
  // Nhận bộ lọc TỪ URL một lần khi router sẵn sàng, ngay trong render - lượt ghi ngược không thấy bộ lọc rỗng.
  const [adopted, setAdopted] = useState(false);
  if (router.isReady && !adopted) {
    setAdopted(true);
    setFilter(moderationFilterFromQuery(router.query));
  }
  useUrlPagingSync([paging], adopted ? moderationFilterToQuery(filter) : undefined);
  // Đổi bộ lọc ⇒ về trang 1 (trang 4 của một tập khác là trang rỗng) và bỏ chọn (mục đã chọn không còn trên bảng).
  const applyFilter = (next: ModerationFilter) => {
    setFilter(next);
    setPage(1);
    setSelected(new Set());
  };

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!paging.ready || !adopted || mfaRequired) return;
      setLoading(true);
      setError(null);
      const q = new URLSearchParams({
        kind: filter.kind,
        state: filter.state,
        page: String(page),
        page_size: String(pageSize),
      });
      if (filter.origin !== 'all') q.set('origin', filter.origin);
      const res = await fetch(`/api/content/admin/content?${q}`, { signal }).catch(() => null);
      if (signal?.aborted) return;
      setLoading(false);
      if (!res) return setError({});
      const body = await res.json().catch(() => null);
      if (signal?.aborted) return;
      if (isMfaRequired(res.status, body)) return setMfaRequired(true);
      if (res.status === 401 || res.status === 403) return setDenied(true);
      if (!res.ok) return setError({ code: res.status });
      const data = body as { data?: Row[]; meta?: PageMeta } | null;
      setLoaded(true);
      setRows(Array.isArray(data?.data) ? data.data : []);
      if (data?.meta) paging.setMeta(data.meta);
      setSelected(new Set());
    },
    // `paging` cố ý không nằm trong deps: nó là object mới mỗi lần dựng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, page, pageSize, paging.ready, adopted, mfaRequired]
  );

  useLoader(load, status === 'authenticated');

  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.slug));
  const toggleAll = () => setSelected(allOnPage ? new Set() : new Set(rows.map((r) => r.slug)));
  const toggle = (slug: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });

  const action = filter.state === 'active' ? 'hide' : 'restore';
  const noun = KIND_LABEL[filter.kind].toLowerCase();
  const selectedRows = useMemo(() => rows.filter((r) => selected.has(r.slug)), [rows, selected]);

  const apply = async () => {
    setBusy(true);
    const res = await fetch('/api/content/admin/content/bulk', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: filter.kind, action, slugs: [...selected] }),
    }).catch(() => null);
    setBusy(false);
    setConfirmOpen(false);
    const body = (await res?.json().catch(() => ({}))) as { error?: string; changed?: string[] };
    if (!res?.ok) {
      if (res && isMfaRequired(res.status, body)) return setMfaRequired(true);
      setNotice({ tone: 'danger', text: body?.error || 'Thao tác thất bại - thử lại sau.' });
      return;
    }
    setNotice({
      tone: 'success',
      text: `${action === 'hide' ? 'Đã ẩn' : 'Đã khôi phục'} ${body.changed?.length ?? 0} ${noun}. Trang công khai cập nhật trong tối đa 5 phút.`,
    });
    load();
  };

  const shell = (children: React.ReactNode) => (
    <Layout>
      <Seo title="Kiểm duyệt nội dung" path="/content" noindex />
      {children}
    </Layout>
  );

  if (mfaRequired) return shell(<MfaRequiredNotice />);
  if (denied)
    return shell(
      <Card className="mx-auto max-w-md p-8 text-center">
        <h1 className="mb-2 text-lg font-semibold text-fg">Không có quyền</h1>
        <p className="text-fg-secondary">Trang này dành cho quản trị viên.</p>
      </Card>
    );

  const columns: Column<Row>[] = [
    {
      key: 'select',
      header: (
        <input
          type="checkbox"
          aria-label="Chọn cả trang"
          checked={allOnPage}
          onChange={toggleAll}
          disabled={rows.length === 0}
          className="h-4 w-4 align-middle accent-(--primary)"
        />
      ),
      className: 'w-10',
      cell: (r) => (
        <input
          type="checkbox"
          aria-label={`Chọn ${r.title}`}
          checked={selected.has(r.slug)}
          onChange={() => toggle(r.slug)}
          className="h-4 w-4 align-middle accent-(--primary)"
        />
      ),
    },
    {
      key: 'title',
      header: 'Tiêu đề',
      className: 'min-w-56',
      cell: (r) => (
        <div className="py-1">
          <a
            href={`${MAIN_URL}/${filter.kind === 'post' ? 'blog' : 'docs'}/${r.slug}`}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-fg hover:text-link"
          >
            {r.title}
          </a>
          <div className="max-w-md truncate font-mono text-xs text-fg-muted">{r.slug}</div>
        </div>
      ),
    },
    {
      key: 'origin',
      header: 'Nguồn',
      hideBelow: 'md',
      cell: (r) =>
        r.origin === 'agent' ? (
          <StatusBadge tone="warning">Toà soạn AI</StatusBadge>
        ) : (
          <StatusBadge tone="neutral">Người viết</StatusBadge>
        ),
    },
    {
      key: 'length',
      header: 'Độ dài',
      hideBelow: 'md',
      align: 'right',
      className: 'font-mono text-xs text-fg-muted',
      cell: (r) => r.contentLength.toLocaleString('vi-VN'),
    },
    {
      key: 'at',
      header: filter.state === 'active' ? 'Tạo lúc' : 'Ẩn lúc',
      hideBelow: 'sm',
      className: 'whitespace-nowrap text-xs text-fg-muted',
      cell: (r) => formatDateTimeVN(filter.state === 'active' ? r.createdAt : r.deletedAt),
    },
  ];

  const filtered =
    filter.kind !== MODERATION_DEFAULT.kind ||
    filter.state !== MODERATION_DEFAULT.state ||
    filter.origin !== MODERATION_DEFAULT.origin;

  return shell(
    <>
      <PageHeader
        eyebrow="Nội dung"
        title="Kiểm duyệt nội dung"
        description="Ẩn hàng loạt nội dung trùng lặp hoặc kém chất lượng - nhất là nội dung do Toà soạn AI (đã gỡ) sinh ra. Ẩn là xoá mềm: khôi phục được ở trạng thái “Đã ẩn”, mọi thao tác ghi vào nhật ký quản trị."
        actions={
          <Button
            size="sm"
            variant={action === 'hide' ? 'danger' : 'primary'}
            disabled={selected.size === 0 || busy}
            onClick={() => setConfirmOpen(true)}
          >
            {action === 'hide' ? 'Ẩn' : 'Khôi phục'} {selected.size || ''} mục đã chọn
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
        label={`Danh sách ${noun} để kiểm duyệt`}
        noun={noun}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={() => load()}
        filtered={filtered}
        onClearFilters={() => applyFilter(MODERATION_DEFAULT)}
        empty={{
          title: 'Không còn nội dung cần dọn',
          explain: 'Không có tài liệu nào do Toà soạn AI sinh đang hiện trên trang công khai.',
        }}
        toolbar={
          <Toolbar>
            <FilterSelect
              label="Loại"
              value={filter.kind}
              onChange={(kind) => applyFilter({ ...filter, kind: kind as Kind })}
              options={[
                { value: 'doc', label: 'Tài liệu' },
                { value: 'post', label: 'Bài viết' },
              ]}
            />
            <FilterSelect
              label="Trạng thái"
              value={filter.state}
              onChange={(state) =>
                applyFilter({ ...filter, state: state as ModerationFilter['state'] })
              }
              options={[
                { value: 'active', label: 'Đang hiện' },
                { value: 'deleted', label: 'Đã ẩn' },
              ]}
            />
            <FilterSelect
              label="Nguồn"
              value={filter.origin}
              onChange={(origin) =>
                applyFilter({ ...filter, origin: origin as ModerationFilter['origin'] })
              }
              options={[
                { value: 'agent', label: 'Toà soạn AI (đã gỡ)' },
                { value: 'human', label: 'Người viết' },
                { value: 'all', label: 'Mọi nguồn' },
              ]}
            />
          </Toolbar>
        }
        footer={{
          meta,
          pageSize,
          selectedCount: selected.size,
          onClearSelection: () => setSelected(new Set()),
          onPageSize: (size, nextPage) => {
            setPageSize(size);
            setPage(nextPage);
          },
          onPage: setPage,
        }}
      />

      <ConfirmDialog
        open={confirmOpen}
        title={`${action === 'hide' ? 'Ẩn' : 'Khôi phục'} ${selectedRows.length} ${noun}?`}
        confirmLabel={busy ? 'Đang xử lý…' : action === 'hide' ? 'Ẩn' : 'Khôi phục'}
        danger={action === 'hide'}
        busy={busy}
        onConfirm={apply}
        onCancel={() => setConfirmOpen(false)}
      >
        <p>
          {action === 'hide'
            ? 'Các mục sẽ biến khỏi trang công khai và tìm kiếm. Bạn khôi phục được bất cứ lúc nào ở trạng thái “Đã ẩn”.'
            : 'Các mục sẽ hiện lại trên trang công khai.'}
        </p>
        <ul className="mt-3 max-h-48 list-disc overflow-auto pl-5 text-fg">
          {selectedRows.map((r) => (
            <li key={r.id}>{r.title}</li>
          ))}
        </ul>
      </ConfirmDialog>
    </>
  );
}
