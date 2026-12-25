import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Button, ConfirmDialog } from '@tsumind/ui';

import { isMfaRequired } from '../../frontend-main/lib/mfa';
import { useLoader } from '../../frontend-main/lib/useLoader';
import { DataTable, type Column } from './ui/DataTable';
import { Panel } from './ui/Panel';
import { StatusBadge } from './ui/StatusBadge';

/**
 * Quản lý bí danh thư nội bộ `*@tsumind.com` (Cloudflare Email Routing).
 *
 * Điều quan trọng nhất mà giao diện này phải nói đúng: **Cloudflare là nguồn sự
 * thật, bảng của ta chỉ là bản sao**. Vì thế mỗi hàng có cờ "đang sống", và có
 * nút đối soát - hai bên lệch nhau là chuyện bình thường (ai đó sửa tay trên
 * bảng điều khiển Cloudflare), và hình dạng hỏng của nó là thư bị trả về mà
 * không có log nào ở phía ta ghi lại.
 */

type Alias = {
  id: string;
  localPart: string;
  address: string;
  destination: string;
  live: boolean;
  enabled: boolean;
  createdAt: string;
  user: { id: string; username: string } | null;
};

type SyncReport = {
  missingAtCloudflare: Alias[];
  unknownAtCloudflare: Array<{ address: string; destination: string }>;
  destinationMismatch: Array<Alias & { cloudflareDestination: string | null }>;
};

const inputCls =
  'w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-fg ' +
  'placeholder:text-fg-muted focus:border-primary outline-hidden';
const labelCls = 'block text-sm font-medium text-fg-secondary mb-1.5';

const ERR: Record<string, string> = {
  invalid_local_part:
    'Phần trước @ chỉ được dùng chữ thường, số, dấu chấm/gạch, và không mở đầu hay kết thúc bằng dấu.',
  invalid_destination: 'Địa chỉ nhận chuyển tiếp không hợp lệ.',
  alias_taken: 'Bí danh này đã tồn tại.',
  not_found: 'Không tìm thấy.',
  not_configured: 'Chưa cấu hình Cloudflare.',
  cloudflare_failed: 'Cloudflare từ chối thao tác.',
};

async function call(action: string, body: Record<string, unknown> = {}) {
  const r = await fetch(`/api/account/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data } as const;
}

export function EmailAliases({
  onMessage,
  onMfaRequired,
}: {
  onMessage: (tone: string, text: string) => void;
  /// Backend trả 403 MFA_REQUIRED (chủ sở hữu chưa bật 2FA): trang cha thay cả
  /// trang bằng hướng dẫn bật 2FA.
  onMfaRequired?: () => void;
}) {
  const [rows, setRows] = useState<Alias[]>([]);
  const [domain, setDomain] = useState('tsumind.com');
  const [configProblem, setConfigProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sync, setSync] = useState<SyncReport | null>(null);
  const [form, setForm] = useState({ localPart: '', destination: '' });

  // Ref chứ không phải dependency: trang cha truyền một arrow mới mỗi lần vẽ,
  // đưa nó vào deps của `load` là nạp lại danh sách sau MỖI lần vẽ.
  // Cập nhật trong effect: ghi ref trong lúc render là phụ thuộc vào việc
  // render chạy đúng một lần (React có thể bỏ hoặc chạy lại một lượt render).
  const mfaRef = useRef(onMfaRequired);
  useEffect(() => {
    mfaRef.current = onMfaRequired;
  });

  const fail = (r: { status: number; data: { error?: string; detail?: string } }) =>
    isMfaRequired(r.status, r.data)
      ? onMfaRequired?.()
      : onMessage('danger', ERR[r.data?.error || ''] || r.data?.detail || 'Có lỗi xảy ra.');

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    const r = await call('alias/list', { page_size: 200 }).catch(() => null);
    if (signal?.aborted) return;
    setLoading(false);
    setLoaded(true);
    if (!r || !r.ok) {
      if (r && isMfaRequired(r.status, r.data)) mfaRef.current?.();
      else setError({ code: r?.status });
      return;
    }
    const b = r.data as {
      data?: Alias[];
      domain?: string;
      configProblem?: string | null;
    };
    setRows(Array.isArray(b.data) ? b.data : []);
    if (b.domain) setDomain(b.domain);
    setConfigProblem(b.configProblem ?? null);
  }, []);

  useLoader(load);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await call('alias/create', form);
    setBusy(false);
    if (!r.ok) return fail(r);
    onMessage('success', `Đã tạo ${form.localPart}@${domain}.`);
    setForm({ localPart: '', destination: '' });
    load();
  }

  // ST-07: hỏi bằng ConfirmDialog thay `confirm()` của trình duyệt.
  const [pendingRemove, setPendingRemove] = useState<Alias | null>(null);

  async function remove(a: Alias) {
    setPendingRemove(null);
    const r = await call('alias/delete', { id: a.id });
    if (!r.ok) return fail(r);
    onMessage('success', `Đã xoá ${a.address}.`);
    load();
  }

  async function runSync() {
    setBusy(true);
    const r = await call('alias/sync');
    setBusy(false);
    if (!r.ok) return fail(r);
    const rep = r.data as SyncReport;
    setSync(rep);
    const lech =
      rep.missingAtCloudflare.length +
      rep.unknownAtCloudflare.length +
      rep.destinationMismatch.length;
    onMessage(
      lech === 0 ? 'success' : 'warning',
      lech === 0 ? 'Khớp hoàn toàn với Cloudflare.' : `Phát hiện ${lech} điểm lệch.`
    );
  }

  const columns: Column<Alias>[] = [
    {
      key: 'address',
      header: 'Bí danh',
      cell: (a) => (
        <>
          <span className="block font-medium break-all">{a.address}</span>
          {a.user && <Badge tone="neutral">@{a.user.username}</Badge>}
        </>
      ),
    },
    {
      key: 'destination',
      header: 'Chuyển tiếp tới',
      cell: (a) => <span className="break-all text-fg-secondary">{a.destination}</span>,
    },
    {
      key: 'live',
      header: 'Cloudflare',
      // Không gộp vào `enabled`: "tắt" là quyết định của người vận hành, còn cái này là hai bên lệch nhau.
      cell: (a) =>
        a.live ? (
          <StatusBadge tone="success">Đang sống</StatusBadge>
        ) : (
          <StatusBadge tone="danger">Không có bên Cloudflare</StatusBadge>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      cell: (a) => (
        <Button variant="ghost" size="sm" onClick={() => setPendingRemove(a)} disabled={busy}>
          Xoá
        </Button>
      ),
    },
  ];

  return (
    <Panel
      className="mt-6"
      title={`Email nội bộ @${domain}`}
      description="Bí danh chuyển tiếp qua Cloudflare Email Routing. Bảng này chỉ là bản sao - hãy đối soát khi nghi ngờ."
      actions={
        <Button variant="secondary" size="sm" disabled={busy || !!configProblem} onClick={runSync}>
          Đối soát với Cloudflare
        </Button>
      }
    >
      {configProblem && (
        <div className="mb-4 rounded-md border border-warning bg-surface p-3 text-sm">
          <strong className="text-warning">Chưa dùng được:</strong>{' '}
          <span className="text-fg-secondary">{configProblem}</span>
          <div className="mt-1 text-fg-muted">
            Đặt biến ở Render (phía máy chủ), <strong>không</strong> đặt ở Cloudflare Worker - khoá
            API đặt ở Worker sẽ lộ ra trong bản dựng.
          </div>
        </div>
      )}

      <form onSubmit={create} className="mb-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block">
          <span className={labelCls}>Bí danh</span>
          <div className="flex items-center gap-1">
            <input
              className={inputCls}
              value={form.localPart}
              onChange={(e) => setForm({ ...form, localPart: e.target.value.toLowerCase() })}
              placeholder="lien-he"
              autoComplete="off"
            />
            <span className="whitespace-nowrap text-sm text-fg-muted">@{domain}</span>
          </div>
        </label>
        <label className="block">
          <span className={labelCls}>Chuyển tiếp tới</span>
          <input
            className={inputCls}
            type="email"
            value={form.destination}
            onChange={(e) => setForm({ ...form, destination: e.target.value })}
            placeholder="hop-thu-that@gmail.com"
            autoComplete="off"
          />
        </label>
        <Button type="submit" disabled={busy || !!configProblem}>
          {busy ? 'Đang tạo…' : 'Tạo bí danh'}
        </Button>
      </form>

      <p className="mb-3 text-xs text-fg-muted">
        Cloudflare chỉ giao thư tới hộp thư <strong>đã xác minh</strong> ở phía họ. Địa chỉ chưa xác
        minh vẫn tạo được quy tắc nhưng thư sẽ không tới nơi.
      </p>

      <DataTable<Alias>
        label="Bí danh email"
        noun="bí danh"
        columns={columns}
        rows={rows}
        rowKey={(a) => a.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={() => load()}
        empty={{ explain: 'Chưa có bí danh nào.' }}
      />

      {sync && (
        <div className="mt-5 rounded-md border border-line bg-subtle p-4 text-sm">
          <h3 className="mb-2 font-semibold text-fg">Kết quả đối soát</h3>
          {sync.missingAtCloudflare.length === 0 &&
          sync.unknownAtCloudflare.length === 0 &&
          sync.destinationMismatch.length === 0 ? (
            <p className="text-fg-secondary">Hai bên khớp nhau hoàn toàn.</p>
          ) : (
            <ul className="space-y-1.5 text-fg-secondary">
              {sync.missingAtCloudflare.map((a) => (
                <li key={a.id}>
                  <strong className="text-danger">Thiếu bên Cloudflare:</strong> {a.address} - thư
                  gửi tới địa chỉ này đang bị trả về.
                </li>
              ))}
              {sync.unknownAtCloudflare.map((r) => (
                <li key={r.address}>
                  <strong className="text-warning">Chỉ có bên Cloudflare:</strong> {r.address} →{' '}
                  {r.destination} - đang nhận thư thật mà trang này không quản.
                </li>
              ))}
              {sync.destinationMismatch.map((a) => (
                <li key={a.id}>
                  <strong className="text-warning">Lệch đích:</strong> {a.address} - ở đây ghi{' '}
                  {a.destination}, Cloudflare đang chuyển tới {a.cloudflareDestination}.
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <ConfirmDialog
        open={!!pendingRemove}
        title="Xoá bí danh?"
        confirmLabel="Xoá bí danh"
        danger
        busy={busy}
        onConfirm={() => pendingRemove && remove(pendingRemove)}
        onCancel={() => setPendingRemove(null)}
      >
        Thư gửi tới <span className="font-mono">{pendingRemove?.address}</span> sẽ bị trả về.
      </ConfirmDialog>
    </Panel>
  );
}
