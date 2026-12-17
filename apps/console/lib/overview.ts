/**
 * Số liệu của trang Tổng quan (CON1-b). Mỗi số đọc từ endpoint đã gác quyền của khu tương ứng; `min` ở đây chỉ để
 * KHÔNG gọi thứ chắc chắn bị 403. Đọc không được ⇒ `null` (hiện "-"), không bao giờ 0.
 */
import type { IconName } from '@tsumind/ui';
import { hasAtLeastRole, type Role } from '@tsumind/types';

export type StatKey = 'pending' | 'reports' | 'unsealed' | 'unsafe' | 'events' | 'newAccounts';

type Request = { url: string; init?: { method: 'POST'; body: Record<string, unknown> } };

export type StatSpec = {
  key: StatKey;
  label: string;
  hint: string;
  icon: IconName;
  href: string;
  min: Role;
  /** Có chữ này ⇒ số > 0 là việc cần làm ngay; `{n}` được thay bằng số. */
  todo?: string;
  request: (now: Date) => Request;
  read: (body: unknown) => number | null;
};

const DAY = 24 * 60 * 60 * 1000;

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : null;

const releases: Request = { url: '/api/content/admin/release-security?page_size=10' };

/** Tổng các trạng thái trong `summary`; thiếu một khoá cũng là không đọc được. */
const states =
  (...keys: string[]) =>
  (body: unknown): number | null => {
    const summary = obj(obj(body)?.summary);
    if (!summary) return null;
    let sum = 0;
    for (const k of keys) {
      const v = num(summary[k]);
      if (v === null) return null;
      sum += v;
    }
    return sum;
  };

const total = (body: unknown): number | null => num(obj(obj(body)?.meta)?.total);

const since = (url: string, now: Date, days: number): Request => ({
  url,
  init: {
    method: 'POST',
    body: { createdFrom: new Date(now.getTime() - days * DAY).toISOString(), page_size: 10 },
  },
});

export const STATS: StatSpec[] = [
  {
    key: 'pending',
    label: 'Bài chờ duyệt',
    hint: 'Mọi tác giả',
    icon: 'check-circle',
    href: '/review',
    min: 'MODERATOR',
    todo: 'Duyệt {n} bài đang chờ',
    request: () => ({ url: '/api/content/admin/posts?status=PENDING&page_size=10' }),
    read: (body) => {
      const counts = obj(obj(body)?.counts);
      return counts ? num(counts.PENDING ?? 0) : null;
    },
  },
  {
    key: 'reports',
    label: 'Báo cáo nội dung mở',
    hint: 'Người đọc gửi, chưa xử lý',
    icon: 'flag',
    href: '/moderation',
    min: 'MODERATOR',
    todo: 'Xem {n} báo cáo mới',
    request: () => ({ url: '/api/content/admin/reports?status=MOI&page_size=10' }),
    read: (body) => {
      const counts = obj(obj(body)?.counts);
      return counts ? num(counts.MOI ?? 0) : null;
    },
  },
  {
    key: 'unsafe',
    label: 'Bản phát hành có sự cố',
    hint: 'Lệch toàn vẹn, nghi mã độc, chữ ký lỗi',
    icon: 'shield',
    href: '/release-security',
    min: 'ADMIN',
    todo: 'Xử lý {n} bản phát hành có sự cố',
    request: () => releases,
    read: states('LECH_TOAN_VEN', 'NGHI_MA_DOC', 'CHU_KY_LOI'),
  },
  {
    key: 'unsealed',
    label: 'Chờ niêm phong',
    hint: 'Bản chưa niêm phong thì chưa công bố được',
    icon: 'seal',
    href: '/release-security',
    min: 'ADMIN',
    todo: 'Niêm phong {n} bản phát hành',
    request: () => releases,
    read: states('CHUA_NIEM_PHONG'),
  },
  {
    key: 'events',
    label: 'Sự kiện bảo mật',
    hint: 'Trong 24 giờ qua',
    icon: 'shield',
    href: '/security',
    min: 'OWNER',
    request: (now) => since('/api/account/useradmin/security', now, 1),
    read: total,
  },
  {
    key: 'newAccounts',
    label: 'Tài khoản mới',
    hint: 'Trong 7 ngày qua',
    icon: 'users',
    href: '/accounts',
    min: 'OWNER',
    request: (now) => since('/api/account/useradmin/list', now, 7),
    read: total,
  },
];

export const statsFor = (role: string | undefined): StatSpec[] =>
  STATS.filter((s) => hasAtLeastRole(role, s.min));

export type StatValues = Partial<Record<StatKey, number | null>>;

export type Todo = { key: StatKey; text: string; href: string };

/** `failed` = có mục việc không đọc được ⇒ trang KHÔNG được nói "không có việc gì". */
export function todosFor(
  specs: StatSpec[],
  values: StatValues
): { items: Todo[]; failed: boolean } {
  const items: Todo[] = [];
  let failed = false;
  for (const s of specs) {
    if (!s.todo) continue;
    const n = values[s.key] ?? null;
    if (n === null) failed = true;
    else if (n > 0) items.push({ key: s.key, href: s.href, text: s.todo.replace('{n}', `${n}`) });
  }
  return { items, failed };
}
