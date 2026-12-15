import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/router';
import Seo from '../components/Seo';
import { useSession, signIn } from '../lib/session';
import { Card, Button } from '@tsumind/ui';
import { Layout } from '../components/Layout';
import { PageHeader } from '../components/ui/PageHeader';
import { DataTable, type Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { DateInput, FilterSelect, SearchInput, Toolbar } from '../components/ui/Toolbar';
import {
  EMPTY_SECURITY_FILTER,
  isSecurityFiltered,
  securityEventTone,
  securityFilterFromQuery,
  securityRequestFilter,
  type SecurityFilter,
} from '../lib/securityLog';
import type { SortDir } from '../lib/table';
import type { PageMeta } from '@tsumind/types';

import { useUrlPaging, useUrlPagingSync } from '../../frontend-main/lib/useUrlPaging';
import {
  SECURITY_EVENT_LABELS,
  deviceOf,
  securityEventLabel,
  type SecurityEvent,
} from '../../frontend-main/components/SecurityEventList';
import { MfaRequiredNotice } from '../../frontend-main/components/MfaRequiredNotice';
import { isMfaRequired } from '../../frontend-main/lib/mfa';
import { useLoader } from '../../frontend-main/lib/useLoader';
import { formatDateTimeVN } from '../../frontend-main/lib/format';
import { hienIp } from '../../frontend-main/lib/ip';

export { getServerSideProps } from '../lib/ssr';

// Console nhật ký bảo mật xuyên tài khoản - CHỈ OWNER (tsumind).
//
// Cổng thật ở auth-service (requireOwner, đọc User.role từ DB, fail closed);
// trang này bám PHẢN HỒI backend (401/403) chứ không tin `session.role` (có thể
// cũ - xem gotcha token.role ở CLAUDE.md).

async function call(action: string, body: Record<string, unknown>, signal?: AbortSignal) {
  const r = await fetch(`/api/account/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data } as const;
}

const COLUMNS: Column<SecurityEvent>[] = [
  {
    key: 'at',
    header: 'Thời điểm',
    sortable: true,
    firstDir: 'desc',
    className: 'whitespace-nowrap',
    cell: (e) => <span className="font-mono text-xs">{formatDateTimeVN(e.createdAt)}</span>,
  },
  {
    key: 'type',
    header: 'Sự kiện',
    cell: (e) => (
      <div className="flex flex-col items-start gap-1">
        <StatusBadge tone={securityEventTone(e.type)}>{securityEventLabel(e.type)}</StatusBadge>
        {(e.byAdmin || e.note) && (
          <span className="text-xs text-fg-muted">
            {[e.byAdmin && `bởi quản trị${e.actorName ? ` (${e.actorName})` : ''}`, e.note]
              .filter(Boolean)
              .join(' · ')}
          </span>
        )}
      </div>
    ),
  },
  {
    key: 'user',
    header: 'Tài khoản',
    cell: (e) => (
      <>
        <span className="font-medium">@{e.username}</span>
        {e.userDisplayName && (
          <span className="block text-xs text-fg-muted">{e.userDisplayName}</span>
        )}
      </>
    ),
  },
  {
    key: 'ip',
    header: 'IP',
    hideBelow: 'md',
    cell: (e) => <span className="font-mono text-xs">{e.ip ? hienIp(e.ip) : '-'}</span>,
  },
  {
    key: 'device',
    header: 'Thiết bị',
    hideBelow: 'lg',
    cell: (e) => deviceOf(e.userAgent) ?? '-',
  },
];

const TYPE_OPTIONS = [
  { value: '', label: 'Tất cả' },
  ...Object.entries(SECURITY_EVENT_LABELS)
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'vi')),
];

export default function AdminSecurity() {
  const { status } = useSession();
  const router = useRouter();
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [denied, setDenied] = useState(false);
  /// 403 MFA_REQUIRED: là OWNER nhưng chưa bật 2FA - KHÁC "không có quyền".
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [filter, setFilter] = useState<SecurityFilter>(EMPTY_SECURITY_FILTER);
  const [order, setOrder] = useState<SortDir>('desc');
  // URL thắng lựa chọn đã nhớ, lựa chọn đã nhớ thắng mặc định 10 (mục 5).
  const paging = useUrlPaging('admin-security');
  const { page, setPage, pageSize, setPageSize, meta } = paging;

  // Nhận bộ lọc TỪ URL một lần, khi router sẵn sàng - ngay trong render nên lượt ghi ngược không thấy bộ lọc rỗng.
  const [adopted, setAdopted] = useState(false);
  if (router.isReady && !adopted) {
    setAdopted(true);
    setFilter(securityFilterFromQuery(router.query));
    if (router.query.order === 'asc') setOrder('asc');
  }
  useUrlPagingSync(
    [paging],
    adopted ? { ...filter, order: order === 'asc' ? 'asc' : '' } : undefined
  );

  // Đổi bộ lọc là đổi tập kết quả ⇒ về trang 1.
  const apply = (patch: Partial<SecurityFilter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!paging.ready || !adopted || mfaRequired) return;
      setLoading(true);
      setError(null);
      let r: Awaited<ReturnType<typeof call>>;
      try {
        r = await call(
          'useradmin/security',
          { page, page_size: pageSize, order, ...securityRequestFilter(filter) },
          signal
        );
      } catch {
        if (signal?.aborted) return;
        setLoading(false);
        setLoaded(true);
        setError({});
        return;
      }
      if (signal?.aborted) return;
      setLoading(false);
      setLoaded(true);
      if (isMfaRequired(r.status, r.data)) {
        setMfaRequired(true);
        return;
      }
      if (r.status === 401 || r.status === 403) {
        setDenied(true);
        return;
      }
      const body = r.data as { data?: SecurityEvent[]; meta?: PageMeta };
      if (!r.ok || !Array.isArray(body?.data)) {
        setError({ code: r.status });
        return;
      }
      setEvents(body.data);
      if (body.meta) paging.setMeta(body.meta);
    },
    // `paging` cố ý không nằm trong deps: nó là object mới mỗi lần dựng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, pageSize, paging.ready, adopted, filter, order, mfaRequired]
  );

  useLoader(load, status === 'authenticated');

  const frame = (children: React.ReactNode) => (
    <Layout>
      <Seo title="Nhật ký bảo mật" path="/security" noindex />
      {children}
    </Layout>
  );

  if (status === 'loading')
    return frame(<Card className="p-8 text-center text-fg-muted">Đang tải…</Card>);

  if (status === 'unauthenticated')
    return frame(
      <Card className="mx-auto max-w-md p-8 text-center">
        <p className="mb-4 text-fg-secondary">Bạn cần đăng nhập để tiếp tục.</p>
        <Button onClick={() => signIn()} size="lg">
          Đăng nhập
        </Button>
      </Card>
    );

  if (mfaRequired) return frame(<MfaRequiredNotice />);

  if (denied)
    return frame(
      <Card className="mx-auto max-w-md p-8 text-center">
        <h1 className="mb-2 text-lg font-semibold text-fg">Không có quyền</h1>
        <p className="text-fg-secondary">Trang này chỉ dành cho tài khoản chủ sở hữu (OWNER).</p>
      </Card>
    );

  const filtered = isSecurityFiltered(filter);
  const clear = () => apply(EMPTY_SECURITY_FILTER);

  return frame(
    <>
      <PageHeader
        eyebrow="Chủ sở hữu"
        title="Nhật ký bảo mật"
        description="Sự kiện bảo mật của mọi tài khoản: đăng nhập, đổi mật khẩu/email, 2FA, passkey, đổi vai trò, thu hồi phiên."
        actions={
          <Button variant="secondary" size="sm" onClick={() => load()}>
            Làm mới
          </Button>
        }
      />
      <DataTable<SecurityEvent>
        label="Sự kiện bảo mật"
        noun="sự kiện"
        columns={COLUMNS}
        rows={events}
        rowKey={(e) => e.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={() => load()}
        sort={{ key: 'at', dir: order }}
        onSort={(s) => {
          setOrder(s?.dir ?? 'desc');
          setPage(1);
        }}
        filtered={filtered}
        onClearFilters={clear}
        empty={{ explain: 'Chưa tài khoản nào phát sinh sự kiện bảo mật.' }}
        toolbar={
          <Toolbar
            end={
              filtered ? (
                <Button variant="secondary" size="sm" onClick={clear}>
                  Xoá bộ lọc
                </Button>
              ) : undefined
            }
          >
            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <span className="text-xs text-fg-muted" aria-hidden="true">
                Tài khoản
              </span>
              <SearchInput
                label="Tìm theo tài khoản"
                placeholder="Tên đăng nhập hoặc tên hiển thị"
                value={filter.q}
                onSearch={(q) => apply({ q })}
              />
            </div>
            <FilterSelect
              label="Loại sự kiện"
              value={filter.type}
              options={TYPE_OPTIONS}
              onChange={(type) => apply({ type })}
            />
            <DateInput
              label="Từ ngày"
              value={filter.from}
              max={filter.to}
              onChange={(from) => apply({ from })}
            />
            <DateInput
              label="Đến ngày"
              value={filter.to}
              min={filter.from}
              onChange={(to) => apply({ to })}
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
    </>
  );
}
