import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Badge, Button, Card, ConfirmDialog, Input, Modal } from '@tsumind/ui';
import type { BadgeTone } from '@tsumind/ui';
import { formatDateTimeVN } from '../../../frontend-main/lib/format';
import type { PageMeta } from '@tsumind/types';

import { useUrlPaging, useUrlPagingSync } from '../../../frontend-main/lib/useUrlPaging';
import { EmailAliases } from '../EmailAliases';
import { MfaRequiredNotice } from '../../../frontend-main/components/MfaRequiredNotice';
import { isMfaRequired, isStepUpRequired, requestStepUp } from '../../../frontend-main/lib/mfa';
import {
  AccountFilters,
  EMPTY_FILTER,
  OriginCell,
  isFilterEmpty,
  methodLabel,
  type AccountFilter,
  type Facets,
} from '../AccountFilters';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import {
  DEFAULT_SORT,
  accountBadges,
  accountFilterFromQuery,
  accountRequestFilter,
  accountSortFromQuery,
  accountUrlParams,
} from '../../lib/accounts';
import type { SortState } from '../../lib/table';
import { DataTable, type Column } from '../ui/DataTable';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';

// Trang quản lý tài khoản & phân quyền - CHỈ tài khoản OWNER (tsumind) dùng được.
//
// Cổng thật nằm ở auth-service (requireOwner, đọc User.role từ DB, fail closed);
// trang này chỉ là giao diện. Vì thế gating ở đây bám theo PHẢN HỒI của backend
// (401/403) chứ không tin `session.role` - `token.role` của next-auth chỉ ghi ở
// lần đăng nhập đầu nên có thể cũ (xem gotcha ở CLAUDE.md). Backend luôn là nơi
// quyết định; giao diện chỉ hiển thị cho đúng.

// OWNER cố ý VẮNG MẶT khỏi danh sách cấp được: bậc cao nhất chỉ đến từ seed/DB.
// VIP gỡ khỏi danh sách cùng Con dấu (04/11/2026) - khớp ASSIGNABLE_ROLES của
// auth-service. Tài khoản cũ đang mang VIP vẫn HIỂN THỊ đúng nhờ ROLE_LABEL.
const ASSIGNABLE: { value: string; label: string }[] = [
  { value: 'MEMBER', label: 'Thành viên' },
  { value: 'AUTHOR', label: 'Đăng bài' },
  { value: 'MODERATOR', label: 'Điều hành' },
  { value: 'ADMIN', label: 'Quản trị' },
];

const ROLE_LABEL: Record<string, string> = {
  GUEST: 'Khách',
  MEMBER: 'Thành viên',
  AUTHOR: 'Đăng bài',
  VIP: 'VIP (cũ)',
  MODERATOR: 'Điều hành',
  ADMIN: 'Quản trị',
  OWNER: 'Chủ sở hữu',
};

const ROLE_TONE: Record<string, BadgeTone> = {
  GUEST: 'neutral',
  MEMBER: 'neutral',
  AUTHOR: 'success',
  VIP: 'teal',
  MODERATOR: 'info',
  ADMIN: 'warning',
  OWNER: 'brand',
};

interface AccountRow {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  role: string;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  /** Dấu vết lần đăng nhập gần nhất - xem ghi chú trên `User` ở schema. */
  lastLoginIp: string | null;
  lastLoginCountry: string | null;
  lastLoginMethod: string | null;
  lockedUntil: string | null;
  /** NĂNG LỰC đăng nhập, không phải lần cuối dùng cách nào. */
  loginMethods?: string[];
  twoFactorEnabled: boolean;
  deactivatedAt: string | null;
  deletionScheduledAt: string | null;
  /** LG3: tạm khoá do quản trị (AUTH_AND_ACCOUNT 9.2). */
  suspendedAt?: string | null;
  suspendedReason?: string | null;
}

const inputCls =
  'w-full rounded-md border border-line bg-base px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus:border-primary outline-hidden';
const labelCls = 'block text-sm font-medium text-fg-secondary mb-1.5';

const ERR: Record<string, string> = {
  invalid_username: 'Tên đăng nhập không hợp lệ (3-32 ký tự, chữ thường/số/._-).',
  invalid_email: 'Email không hợp lệ.',
  invalid_role: 'Vai trò không hợp lệ.',
  invalid_displayName: 'Tên hiển thị không được trống.',
  weak_password: 'Mật khẩu chưa đủ mạnh.',
  username_taken: 'Tên đăng nhập đã có người dùng.',
  email_taken: 'Email đã được đăng ký.',
  cannot_change_self: 'Không thể tự đổi vai trò của chính mình.',
  cannot_delete_self: 'Không thể tự xoá tài khoản của chính mình.',
  cannot_target_owner: 'Không thao tác được lên tài khoản chủ sở hữu.',
  has_linked_records: 'Tài khoản có dữ liệu liên kết - hãy thu hồi vai trò và phiên thay vì xoá.',
  not_found: 'Không tìm thấy tài khoản.',
  forbidden: 'Chỉ tài khoản chủ sở hữu mới vào được trang này.',
  reason_required: 'Cần nhập lý do.',
  reason_too_long: 'Lý do dài quá 500 ký tự.',
  already_suspended: 'Tài khoản đã đang bị tạm khoá.',
  not_suspended: 'Tài khoản không bị tạm khoá.',
};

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

/**
 * Token step-up còn dùng được (chừa 15 giây cho độ trễ mạng), hay phải hỏi lại.
 * Đặt ngoài component: đọc đồng hồ là thao tác không thuần, chỉ được nằm trong
 * handler, không nằm trong thân component.
 */
function stillValidToken(c: { token: string; expiresAt: number } | null): string | null {
  return c && c.expiresAt - 15_000 > Date.now() ? c.token : null;
}

/** Hạn của token do máy chủ trả; đọc hỏng thì giả định 4 phút (máy chủ cấp 5). */
function expiryOrDefault(parsed: number): number {
  return Number.isFinite(parsed) ? parsed : Date.now() + 4 * 60_000;
}

export type AccountsAdminProps = {
  /** Trạng thái phiên do trang chứa cấp: tsumind.com dùng `useSession`, console đọc ở máy chủ. */
  status: 'loading' | 'authenticated' | 'unauthenticated';
  /** Khung trang (header/footer) của nơi chứa. PHẢI là tham chiếu ổn định, nếu không cây con bị dựng lại mỗi lượt. */
  Frame: React.ComponentType<{ children: React.ReactNode }>;
  onSignIn: () => void;
};

export function AccountsAdmin({ status, Frame, onSignIn }: AccountsAdminProps) {
  const [rows, setRows] = useState<AccountRow[]>([]);
  // URL thắng lựa chọn đã nhớ, và lựa chọn đã nhớ thắng mặc định 10 (mục 5).
  const paging = useUrlPaging('admin-accounts');
  const { page, setPage, pageSize, setPageSize, meta } = paging;
  const [denied, setDenied] = useState(false);
  /// 403 MFA_REQUIRED: là OWNER nhưng chưa bật 2FA - KHÁC "không có quyền", và
  /// thay cả trang bằng hướng dẫn bật 2FA, thôi gọi API từ đó.
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<AccountFilter>(EMPTY_FILTER);
  const [facets, setFacets] = useState<Facets>({ role: [], country: [] });
  const [totalUnfiltered, setTotalUnfiltered] = useState(0);
  /**
   * Các hàng đang chọn, giữ theo ID chứ không theo chỉ số.
   *
   * Chỉ số thì đổi nghĩa mỗi lần lật trang hoặc đổi bộ lọc, và thao tác hàng
   * loạt khi đó sẽ áp lên NHỮNG NGƯỜI KHÁC với những người đang hiện sáng - một
   * lỗi không có cách nào lấy lại được sau khi bấm.
   */
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  /**
   * Xác thực lại (step-up, G7). Đổi vai trò và xoá tài khoản đòi mã TOTP < 5
   * phút. Token giữ trong bộ nhớ trang (KHÔNG localStorage) để vài thao tác liền
   * nhau không phải gõ mã lại; máy chủ vẫn là nơi quyết định - hết hạn hay bị
   * thu hồi thì nó trả STEP_UP_REQUIRED và hộp nhập mã mở lại.
   */
  const stepUpRef = useRef<{ token: string; expiresAt: number } | null>(null);
  const [stepUpPrompt, setStepUpPrompt] = useState<{
    label: string;
    run: (token: string) => Promise<void>;
  } | null>(null);
  const [stepUpCode, setStepUpCode] = useState('');
  const [stepUpError, setStepUpError] = useState('');
  const [stepUpBusy, setStepUpBusy] = useState(false);

  // Những hàng thao tác hàng loạt CHẠM ĐƯỢC trên trang này. OWNER bị loại ở
  // đây, cùng chỗ với ô kiểm - để "chọn tất cả" không bao giờ đưa OWNER vào một
  // danh sách rồi mới bị máy chủ từ chối từng cái một.
  const selectableIds = useMemo(
    () => rows.filter((u) => u.role !== 'OWNER').map((u) => u.id),
    [rows]
  );

  const router = useRouter();
  const [sort, setSort] = useState<NonNullable<SortState>>(DEFAULT_SORT);

  // Nhận bộ lọc TỪ URL một lần, khi router sẵn sàng - ngay trong render nên lượt ghi ngược không thấy bộ lọc rỗng
  // (nếu không nó xoá bộ lọc trong liên kết người ta vừa mở).
  const [adopted, setAdopted] = useState(false);
  if (router.isReady && !adopted) {
    setAdopted(true);
    setFilter(accountFilterFromQuery(router.query));
    setSort(accountSortFromQuery(router.query));
  }
  useUrlPagingSync([paging], adopted ? accountUrlParams(filter, sort) : undefined);

  // Đổi bộ lọc là đổi tập kết quả ⇒ về trang 1 và bỏ chọn hết: giữ trang 7 trông y hệt "không tìm thấy ai", giữ
  // lựa chọn thì thanh thao tác vẫn nói "đã chọn 12" trong khi không hàng nào sáng.
  const applyFilter = (next: AccountFilter) => {
    setFilter(next);
    setPage(1);
    setSelected(new Set());
  };
  /** Đã có ít nhất một phản hồi: phân biệt "đang tải lần đầu" với "tải lại" (DATA_TABLE.md mục 4). */
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [msg, setMsg] = useState<{ tone: BadgeTone; text: string } | null>(null);

  // Form tạo tài khoản
  const [form, setForm] = useState({
    username: '',
    email: '',
    displayName: '',
    password: '',
    role: 'AUTHOR',
  });
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState('');
  /** Thao tác đang chờ xác nhận (thay `confirm()`/`prompt()` của trình duyệt, ST-07). */
  const [pending, setPending] = useState<
    | { kind: 'revoke' | 'delete' | 'suspend'; user: AccountRow }
    | { kind: 'role'; user: AccountRow; role: string }
    | { kind: 'bulk'; users: AccountRow[] }
    | null
  >(null);
  const [reason, setReason] = useState('');

  const flash = (tone: BadgeTone, text: string) => setMsg({ tone, text });
  const flashErr = (data: { error?: string; detail?: string }) =>
    flash('danger', ERR[data?.error || ''] || data?.detail || data?.error || 'Có lỗi xảy ra.');
  const fail = (r: { status: number; data: { error?: string; detail?: string } }) =>
    isMfaRequired(r.status, r.data) ? setMfaRequired(true) : flashErr(r.data);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!paging.ready || !adopted || mfaRequired) return;
      setLoading(true);
      setError(null);
      let r: Awaited<ReturnType<typeof call>>;
      try {
        // Đổi mốc PHẢI tải lại từ máy chủ (DATA_TABLE.md mục 4) - không tải sẵn rồi cắt ở máy khách.
        r = await call(
          'useradmin/list',
          {
            page,
            page_size: pageSize,
            sort: sort.key,
            order: sort.dir,
            ...accountRequestFilter(filter),
          },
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
      const body = r.data as {
        data?: AccountRow[];
        meta?: PageMeta;
        facets?: Facets;
        total_unfiltered?: number;
      };
      // Máy chủ lỗi KHÔNG được trông như "chưa có tài khoản nào".
      if (!r.ok || !Array.isArray(body?.data)) {
        setError({ code: r.status });
        return;
      }
      setRows(body.data);
      if (body.meta) paging.setMeta(body.meta);
      if (body.facets) setFacets(body.facets);
      if (typeof body.total_unfiltered === 'number') setTotalUnfiltered(body.total_unfiltered);
    },
    // `paging` cố ý không nằm trong deps: nó là object mới mỗi lần dựng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, pageSize, paging.ready, adopted, filter, sort, mfaRequired]
  );

  useLoader(load, status === 'authenticated');

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    const r = await call('useradmin/create', form);
    setCreating(false);
    if (!r.ok) {
      if (isMfaRequired(r.status, r.data)) return setMfaRequired(true);
      // Lỗi hiện TRONG hộp thoại - thông báo của trang nằm sau lớp phủ, không ai thấy.
      const d = r.data as { error?: string; detail?: string };
      return setCreateError(ERR[d.error || ''] || d.detail || d.error || 'Có lỗi xảy ra.');
    }
    setCreateOpen(false);
    flash('success', `Đã tạo tài khoản "${form.username}".`);
    setForm({ username: '', email: '', displayName: '', password: '', role: 'AUTHOR' });
    load();
  }

  /**
   * Gọi một thao tác đòi step-up. Có token còn hạn thì dùng luôn; máy chủ đòi
   * xác thực lại (thiếu/hết hạn) thì mở hộp nhập TOTP rồi chạy lại đúng thao tác
   * đó sau khi có token mới.
   */
  async function guarded(
    action: 'useradmin/role' | 'useradmin/delete' | 'useradmin/suspend',
    body: Record<string, unknown>,
    label: string,
    onOk: () => void
  ) {
    const attempt = async (token: string | null) => {
      const r = await call(action, token ? { ...body, stepUp: token } : body);
      if (isStepUpRequired(r.status, r.data)) {
        stepUpRef.current = null;
        setStepUpCode('');
        setStepUpError(token ? 'Phiên xác thực lại đã hết hạn - nhập mã TOTP mới.' : '');
        setStepUpPrompt({ label, run: (t) => attempt(t) });
        return;
      }
      setStepUpPrompt(null);
      if (!r.ok) return fail(r);
      onOk();
    };
    const cached = stepUpRef.current;
    await attempt(stillValidToken(cached));
  }

  async function submitStepUp(e: React.FormEvent) {
    e.preventDefault();
    if (!stepUpPrompt) return;
    if (!/^\d{6}$/.test(stepUpCode.trim())) return setStepUpError('Nhập mã TOTP 6 chữ số.');
    setStepUpBusy(true);
    setStepUpError('');
    const got = await requestStepUp(stepUpCode.trim());
    if (!got) {
      setStepUpBusy(false);
      return setStepUpError('Mã TOTP không đúng hoặc đã hết hạn.');
    }
    const exp = Date.parse(got.expiresAt);
    stepUpRef.current = {
      token: got.token,
      expiresAt: expiryOrDefault(exp),
    };
    await stepUpPrompt.run(got.token);
    setStepUpBusy(false);
  }

  // AD-04: đổi vai trò bắt buộc lý do (máy chủ cũng từ chối khi thiếu - `reason_required`).
  async function changeRole(u: AccountRow, role: string, why: string) {
    if (role === u.role) return;
    await guarded(
      'useradmin/role',
      { id: u.id, role, reason: why },
      `Đổi vai trò của "${u.username}" → ${ROLE_LABEL[role]}`,
      () => {
        flash('success', `Vai trò của "${u.username}" → ${ROLE_LABEL[role]}.`);
        load();
      }
    );
  }

  async function revoke(u: AccountRow) {
    const r = await call('useradmin/revoke', { id: u.id });
    if (!r.ok) return fail(r);
    flash('success', `Đã thu hồi phiên của "${u.username}".`);
  }

  /**
   * Thu hồi phiên cho nhiều tài khoản.
   *
   * Chạy TUẦN TỰ chứ không `Promise.all`: đây là đường ghi vào bảng người dùng,
   * và bắn 200 request song song vào auth-service để tiết kiệm vài giây là đổi
   * một tiện nghi lấy nguy cơ nghẽn chính dịch vụ đăng nhập. Đếm cả số hỏng và
   * báo lại - "đã thu hồi 200" trong khi 37 cái thất bại là một câu nói dối mà
   * người vận hành sẽ tin.
   */
  async function bulkRevoke(targets: AccountRow[]) {
    setBulkBusy(true);
    let done = 0;
    let failed = 0;
    for (const u of targets) {
      const r = await call('useradmin/revoke', { id: u.id });
      // Dừng ở lỗi ĐẦU: chưa bật 2FA thì mọi tài khoản còn lại cũng bị chặn y hệt.
      if (isMfaRequired(r.status, r.data)) {
        setBulkBusy(false);
        setMfaRequired(true);
        return;
      }
      if (r.ok) done++;
      else failed++;
    }
    setBulkBusy(false);
    setSelected(new Set());
    if (failed === 0) flash('success', `Đã thu hồi phiên của ${done} tài khoản.`);
    else flash('warning', `Đã thu hồi ${done} tài khoản, ${failed} tài khoản thất bại.`);
  }

  // LG3: tạm khoá / gỡ tạm khoá. Lý do BẮT BUỘC (vào nhật ký kiểm toán và thư báo cho chủ tài khoản). Không thu
  // hồi phiên: họ vẫn đăng nhập, xem và xuất dữ liệu được; mọi đường ghi trả 403 `account_suspended`.
  async function toggleSuspend(u: AccountRow, why: string) {
    const suspend = !u.suspendedAt;
    await guarded(
      'useradmin/suspend',
      { id: u.id, suspended: suspend, reason: why },
      suspend ? `Tạm khoá "${u.username}"` : `Gỡ tạm khoá "${u.username}"`,
      () => {
        flash(
          'success',
          suspend ? `Đã tạm khoá "${u.username}".` : `Đã gỡ tạm khoá "${u.username}".`
        );
        load();
      }
    );
  }

  async function remove(u: AccountRow) {
    await guarded('useradmin/delete', { id: u.id }, `Xoá vĩnh viễn "${u.username}"`, () => {
      flash('success', `Đã xoá tài khoản "${u.username}".`);
      load();
    });
  }

  async function confirmPending() {
    const p = pending;
    if (!p) return;
    const why = reason.trim();
    setPending(null);
    if (p.kind === 'bulk') return bulkRevoke(p.users);
    if (p.kind === 'revoke') return revoke(p.user);
    if (p.kind === 'delete') return remove(p.user);
    if (p.kind === 'role') return changeRole(p.user, p.role, why);
    return toggleSuspend(p.user, why);
  }

  const ask = (next: NonNullable<typeof pending>) => {
    setReason('');
    setPending(next);
  };

  if (status === 'loading')
    return (
      <Frame>
        <Card className="p-8 text-center text-fg-muted">Đang tải…</Card>
      </Frame>
    );

  if (status === 'unauthenticated')
    return (
      <Frame>
        <Card className="mx-auto max-w-md p-8 text-center">
          <p className="mb-4 text-fg-secondary">Bạn cần đăng nhập để tiếp tục.</p>
          <Button onClick={onSignIn} size="lg">
            Đăng nhập
          </Button>
        </Card>
      </Frame>
    );

  if (mfaRequired)
    return (
      <Frame>
        <MfaRequiredNotice />
      </Frame>
    );

  if (denied)
    return (
      <Frame>
        <Card className="mx-auto max-w-md p-8 text-center">
          <h1 className="mb-2 text-lg font-semibold text-fg">Không có quyền</h1>
          <p className="text-fg-secondary">Trang này chỉ dành cho tài khoản chủ sở hữu (OWNER).</p>
        </Card>
      </Frame>
    );

  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id));
  const toggleOne = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const columns: Column<AccountRow>[] = [
    {
      key: 'select',
      header: (
        <input
          type="checkbox"
          aria-label="Chọn mọi tài khoản trên trang này"
          // Chỉ chọn TRANG NÀY: một ô kiểm âm thầm chọn 4.000 người là thao tác không ai lấy lại được.
          checked={allSelected}
          onChange={(e) => setSelected(e.target.checked ? new Set(selectableIds) : new Set())}
        />
      ),
      className: 'w-10',
      // OWNER không thao tác hàng loạt được. Ẩn ô kiểm thay vì để bấm được rồi lọc ra sau: hiện lên là hứa.
      cell: (u) =>
        u.role === 'OWNER' ? null : (
          <input
            type="checkbox"
            aria-label={`Chọn tài khoản ${u.username}`}
            checked={selected.has(u.id)}
            onChange={(e) => toggleOne(u.id, e.target.checked)}
          />
        ),
    },
    {
      key: 'username',
      header: 'Tài khoản',
      sortable: true,
      cell: (u) => (
        <>
          <span className="block font-medium">{u.displayName || u.username}</span>
          <span className="block text-xs text-fg-muted">@{u.username}</span>
          <span className="block text-xs break-all text-fg-muted">{u.email}</span>
        </>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò',
      cell: (u) =>
        u.role === 'OWNER' ? (
          <Badge tone={ROLE_TONE.OWNER}>{ROLE_LABEL.OWNER}</Badge>
        ) : (
          <select
            // min-w: ô co theo cột hẹp thì nhãn "Đăng bài"/"Thành viên" bị cắt còn "Đăng b".
            className={inputCls + ' w-auto min-w-[8.5rem] py-1.5'}
            aria-label={`Vai trò của ${u.username}`}
            value={u.role}
            // Chọn chưa đổi gì: `value` vẫn là vai trò hiện tại tới khi máy chủ xác nhận và bảng nạp lại.
            onChange={(e) => {
              if (e.target.value !== u.role) ask({ kind: 'role', user: u, role: e.target.value });
            }}
          >
            {ASSIGNABLE.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (u) => (
        <div className="flex flex-col items-start gap-1">
          {accountBadges(u).map((b) => (
            <span key={b.label} title={b.title}>
              <StatusBadge tone={b.tone}>{b.label}</StatusBadge>
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'lastLoginAt',
      header: 'Đăng nhập gần nhất',
      sortable: true,
      firstDir: 'desc',
      cell: (u) => (
        <div className="space-y-1">
          {u.lastLoginAt ? (
            <>
              <span className="block font-mono text-xs whitespace-nowrap">
                {formatDateTimeVN(u.lastLoginAt)}
              </span>
              {u.lastLoginMethod && (
                <span className="block text-xs text-fg-muted">
                  bằng {methodLabel(u.lastLoginMethod.replace(/^oauth:/, ''))}
                </span>
              )}
              {(u.lastLoginIp || u.lastLoginCountry) && (
                <span className="block text-xs">
                  <OriginCell ip={u.lastLoginIp} country={u.lastLoginCountry} />
                </span>
              )}
            </>
          ) : (
            <span className="block text-fg-muted">chưa có</span>
          )}
          {/* Năng lực đăng nhập (không phải lần cuối) + 2FA. */}
          <div className="flex flex-wrap items-center gap-1">
            {(u.loginMethods ?? []).map((m) => (
              <Badge key={m} tone="neutral">
                {methodLabel(m)}
              </Badge>
            ))}
            {(u.loginMethods ?? []).length === 0 && (
              <span className="text-xs text-fg-muted">chưa đặt cách đăng nhập</span>
            )}
            {u.twoFactorEnabled && <Badge tone="success">2FA</Badge>}
          </div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Tạo lúc',
      sortable: true,
      firstDir: 'desc',
      hideBelow: 'lg',
      cell: (u) => <span className="font-mono text-xs">{formatDateTimeVN(u.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      cell: (u) =>
        u.role === 'OWNER' ? (
          <span className="text-fg-muted">-</span>
        ) : (
          <div className="flex flex-col items-stretch gap-1 whitespace-nowrap 2xl:flex-row">
            <Button variant="secondary" size="sm" onClick={() => ask({ kind: 'revoke', user: u })}>
              Thu hồi phiên
            </Button>
            <Button variant="secondary" size="sm" onClick={() => ask({ kind: 'suspend', user: u })}>
              {u.suspendedAt ? 'Gỡ tạm khoá' : 'Tạm khoá'}
            </Button>
            <Button variant="danger" size="sm" onClick={() => ask({ kind: 'delete', user: u })}>
              Xoá
            </Button>
          </div>
        ),
    },
  ];

  const filtered = !isFilterEmpty(filter);
  const clearFilters = () => applyFilter({ ...EMPTY_FILTER });
  const target = pending && pending.kind !== 'bulk' ? pending.user : null;
  const suspending = pending?.kind === 'suspend' && !pending.user.suspendedAt;
  const needsReason = pending?.kind === 'suspend' || pending?.kind === 'role';
  const confirmText =
    pending?.kind === 'role'
      ? { title: 'Đổi vai trò?', button: 'Đổi vai trò' }
      : pending?.kind === 'delete'
        ? { title: 'Xoá vĩnh viễn tài khoản?', button: 'Xoá tài khoản' }
        : pending?.kind === 'suspend'
          ? suspending
            ? { title: 'Tạm khoá tài khoản?', button: 'Tạm khoá' }
            : { title: 'Gỡ tạm khoá tài khoản?', button: 'Gỡ tạm khoá' }
          : { title: 'Thu hồi mọi phiên?', button: 'Thu hồi phiên' };

  return (
    <Frame>
      <PageHeader
        eyebrow="Chủ sở hữu"
        title="Tài khoản & phân quyền"
        description="Tạo tài khoản, đổi vai trò, thu hồi phiên, tạm khoá hoặc xoá. Đổi vai trò, tạm khoá và xoá cần mã TOTP."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => load()}>
              Làm mới
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setCreateError('');
                setCreateOpen(true);
              }}
            >
              Tạo tài khoản
            </Button>
          </>
        }
      />

      {/* Vùng thông báo luôn có trong DOM để trình đọc màn hình bắt được nội dung mới. */}
      <div role="status">
        {msg && (
          <div className="mb-4">
            <Badge tone={msg.tone}>{msg.text}</Badge>
          </div>
        )}
      </div>

      <DataTable<AccountRow>
        label="Tài khoản"
        noun="tài khoản"
        columns={columns}
        rows={rows}
        rowKey={(u) => u.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={() => load()}
        sort={sort}
        onSort={(next) => {
          setSort(next ?? DEFAULT_SORT);
          setPage(1);
          setSelected(new Set());
        }}
        filtered={filtered}
        onClearFilters={clearFilters}
        empty={{ explain: 'Chưa có tài khoản nào được tạo.' }}
        toolbar={
          <>
            <div className="border-b border-line px-4 py-3">
              <AccountFilters
                value={filter}
                onChange={applyFilter}
                facets={facets}
                busy={loading}
              />
            </div>
            {selected.size > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-subtle px-4 py-3">
                <span className="text-sm text-fg-secondary">
                  Đã chọn {selected.size.toLocaleString('vi-VN')} tài khoản trên trang này
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={bulkBusy}
                  onClick={() => {
                    const users = rows.filter((u) => selected.has(u.id) && u.role !== 'OWNER');
                    if (users.length) ask({ kind: 'bulk', users });
                  }}
                >
                  {bulkBusy ? 'Đang thu hồi…' : 'Thu hồi phiên'}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
                  Bỏ chọn
                </Button>
              </div>
            )}
          </>
        }
        footer={{
          meta,
          pageSize,
          totalUnfiltered: filtered ? totalUnfiltered : undefined,
          onPageSize: (size, nextPage) => {
            setPageSize(size);
            setPage(nextPage);
            setSelected(new Set());
          },
          onPage: (next) => {
            setPage(next);
            setSelected(new Set());
          },
        }}
      />

      <EmailAliases
        onMessage={(tone, text) => flash(tone as BadgeTone, text)}
        onMfaRequired={() => setMfaRequired(true)}
      />

      <ConfirmDialog
        open={pending !== null}
        title={confirmText.title}
        confirmLabel={confirmText.button}
        danger={
          pending?.kind === 'delete' ||
          suspending ||
          (pending?.kind === 'role' && (pending.role === 'ADMIN' || pending.role === 'MODERATOR'))
        }
        busy={needsReason && !reason.trim()}
        requireText={pending?.kind === 'delete' ? pending.user.username : undefined}
        onConfirm={confirmPending}
        onCancel={() => setPending(null)}
      >
        {pending?.kind === 'bulk' && (
          <p>{pending.users.length} tài khoản sẽ bị đăng xuất khỏi mọi thiết bị.</p>
        )}
        {pending?.kind === 'revoke' && (
          <p>@{target?.username} sẽ bị đăng xuất khỏi mọi thiết bị.</p>
        )}
        {pending?.kind === 'delete' && (
          <p>Xoá @{target?.username} là thao tác không hoàn tác được.</p>
        )}
        {pending?.kind === 'role' && (
          <label className="block">
            <span className="mb-3 block">
              @{target?.username}: {ROLE_LABEL[pending.user.role]} → {ROLE_LABEL[pending.role]}. Cần
              mã TOTP ở bước sau.
            </span>
            <span className={labelCls}>
              Lý do đổi vai trò (bắt buộc, ghi nhật ký kiểm toán; chủ tài khoản thấy lý do này trong
              nhật ký bảo mật của họ - đừng ghi thông tin nội bộ)
            </span>
            <textarea
              className={inputCls}
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
        )}
        {pending?.kind === 'suspend' && (
          <label className="block">
            <span className={labelCls}>
              Lý do {suspending ? 'tạm khoá' : 'gỡ tạm khoá'} @{target?.username} (bắt buộc, ghi
              nhật ký và gửi thư cho chủ tài khoản)
            </span>
            <textarea
              className={inputCls}
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
        )}
      </ConfirmDialog>

      <Modal
        closeButton={false}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo tài khoản"
      >
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Tên đăng nhập</span>
            <input
              className={inputCls}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="vd: tacgia01"
              autoComplete="off"
            />
          </label>
          <label className="block">
            <span className={labelCls}>Email</span>
            <input
              className={inputCls}
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="vd: tacgia@example.com"
              autoComplete="off"
            />
          </label>
          <label className="block">
            <span className={labelCls}>Tên hiển thị</span>
            <input
              className={inputCls}
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              placeholder="Để trống = dùng tên đăng nhập"
            />
          </label>
          <label className="block">
            <span className={labelCls}>Vai trò</span>
            <select
              className={inputCls}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              {ASSIGNABLE.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className={labelCls}>Mật khẩu ban đầu</span>
            <input
              className={inputCls}
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Người dùng có thể tự đổi sau khi đăng nhập"
              autoComplete="new-password"
            />
          </label>
          {createError && (
            <p className="text-sm text-danger-ink sm:col-span-2" role="alert">
              {createError}
            </p>
          )}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Đang tạo…' : 'Tạo tài khoản'}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        closeButton={false}
        open={stepUpPrompt !== null}
        onClose={() => setStepUpPrompt(null)}
        title="Xác thực lại"
      >
        {stepUpPrompt && (
          <form className="space-y-4" onSubmit={submitStepUp}>
            <p className="text-sm text-fg-secondary">
              {stepUpPrompt.label}. Thao tác này cần mã TOTP từ ứng dụng xác thực; mã đổi lấy phiên
              xác thực lại 5 phút.
            </p>
            <Input
              id="ua-stepup-code"
              label="Mã TOTP"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={stepUpCode}
              onChange={(e) => setStepUpCode(e.target.value)}
              placeholder="6 chữ số"
            />
            {stepUpError && (
              <p className="text-sm text-danger-ink" role="alert">
                {stepUpError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setStepUpPrompt(null)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={stepUpBusy}>
                {stepUpBusy ? 'Đang xử lý…' : 'Xác nhận'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </Frame>
  );
}
