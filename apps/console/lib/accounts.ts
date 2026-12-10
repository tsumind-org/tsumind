/**
 * Logic thuần của trang Tài khoản & phân quyền (CON1-d2): bộ lọc/sắp xếp ↔ URL ↔ request, nhãn trạng thái.
 */
import { emailGraceRemainingMs } from '@tsumind/types';

import { EMPTY_FILTER, type AccountFilter } from '../components/AccountFilters';
import type { SortState } from './table';

type Query = Record<string, string | string[] | undefined>;

const LIST_KEYS = ['role', 'loginMethods', 'country', 'status'] as const;
const DATE_KEYS = ['createdFrom', 'createdTo', 'lastLoginFrom', 'lastLoginTo'] as const;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Khớp danh sách cột máy chủ chịu sắp (`useradmin/list`). */
const SORT_KEYS = ['username', 'createdAt', 'lastLoginAt'];
export const DEFAULT_SORT = { key: 'createdAt', dir: 'desc' } as const;

export function accountFilterFromQuery(query: Query): AccountFilter {
  const one = (k: string) => (typeof query[k] === 'string' ? (query[k] as string) : '');
  const many = (k: string) => {
    const v = query[k];
    return Array.isArray(v) ? v : one(k).split(',').filter(Boolean);
  };
  const out: AccountFilter = { ...EMPTY_FILTER, q: one('q'), ip: one('ip') };
  for (const k of LIST_KEYS) out[k] = many(k);
  for (const k of DATE_KEYS) out[k] = DATE_RE.test(one(k)) ? one(k) : '';
  return out;
}

export function accountSortFromQuery(query: Query): NonNullable<SortState> {
  const key = typeof query.sort === 'string' ? query.sort : '';
  if (!SORT_KEYS.includes(key)) return DEFAULT_SORT;
  return { key, dir: query.order === 'asc' ? 'asc' : 'desc' };
}

/** Mọi khoá đều có mặt: khoá rỗng được `useUrlPagingSync` XOÁ khỏi URL thay vì để `?q=`. */
export function accountUrlParams(
  filter: AccountFilter,
  sort: NonNullable<SortState>
): Record<string, string> {
  // Tên khoá lấy từ bộ lọc RỖNG (tập cố định trong mã), không từ đối tượng dựng ra từ URL.
  const keys = Object.keys(EMPTY_FILTER) as (keyof AccountFilter)[];
  const params = keys.map((k) => {
    const v = filter[k];
    return [k, Array.isArray(v) ? v.join(',') : v] as const;
  });
  const isDefault = sort.key === DEFAULT_SORT.key && sort.dir === DEFAULT_SORT.dir;
  return {
    ...Object.fromEntries(params),
    sort: isDefault ? '' : sort.key,
    order: isDefault ? '' : sort.dir,
  };
}

/**
 * Thân request. `<input type="date">` cho 'YYYY-MM-DD': cận dưới là đầu ngày, cận trên là CUỐI ngày theo giờ địa
 * phương - dùng thẳng thì "đến 25/08" loại sạch mọi bản ghi tạo trong chính ngày 25.
 */
export function accountRequestFilter(filter: AccountFilter): AccountFilter {
  const day = (d: string, time: string) => (d ? new Date(`${d}T${time}`).toISOString() : '');
  return {
    ...filter,
    createdFrom: day(filter.createdFrom, '00:00:00.000'),
    createdTo: day(filter.createdTo, '23:59:59.999'),
    lastLoginFrom: day(filter.lastLoginFrom, '00:00:00.000'),
    lastLoginTo: day(filter.lastLoginTo, '23:59:59.999'),
  };
}

type StatusFields = {
  emailVerified: boolean;
  createdAt: string;
  lockedUntil: string | null;
  suspendedAt?: string | null;
  suspendedReason?: string | null;
  deactivatedAt: string | null;
  deletionScheduledAt: string | null;
};

export type AccountStatusBadge = {
  tone: 'success' | 'warning' | 'danger';
  label: string;
  title?: string;
};

/** Mọi trạng thái đáng chú ý của một tài khoản; không có gì ⇒ "Hoạt động". */
export function accountBadges(u: StatusFields, now = Date.now()): AccountStatusBadge[] {
  const out: AccountStatusBadge[] = [];
  if (u.suspendedAt)
    out.push({ tone: 'danger', label: 'Tạm khoá', title: u.suspendedReason ?? undefined });
  if (u.deletionScheduledAt) out.push({ tone: 'danger', label: 'Hẹn xoá' });
  else if (u.deactivatedAt) out.push({ tone: 'warning', label: 'Vô hiệu hoá' });
  if (u.lockedUntil && Date.parse(u.lockedUntil) > now)
    out.push({ tone: 'warning', label: 'Khoá đăng nhập tạm' });
  if (!u.emailVerified)
    out.push({
      tone: 'warning',
      label:
        emailGraceRemainingMs(null, u.createdAt) > 0
          ? 'Chưa xác minh (còn ân hạn)'
          : 'Chưa xác minh (quá hạn)',
    });
  return out.length ? out : [{ tone: 'success', label: 'Hoạt động' }];
}
