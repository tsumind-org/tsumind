/**
 * Logic thuần của trang Nhật ký bảo mật (CON1-d): bộ lọc ↔ URL ↔ thân request, và sắc nhãn theo loại sự kiện.
 */
export type SecurityFilter = { q: string; type: string; from: string; to: string };

export const EMPTY_SECURITY_FILTER: SecurityFilter = { q: '', type: '', from: '', to: '' };

export function isSecurityFiltered(f: SecurityFilter): boolean {
  return !!(f.q || f.type || f.from || f.to);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Đọc bộ lọc từ `router.query`; ngày sai khuôn bị bỏ (liên kết sửa tay không làm ô ngày kẹt). */
export function securityFilterFromQuery(
  query: Record<string, string | string[] | undefined>
): SecurityFilter {
  const one = (k: string) => (typeof query[k] === 'string' ? (query[k] as string) : '');
  const day = (k: string) => (DAY.test(one(k)) ? one(k) : '');
  return { q: one('q'), type: one('type'), from: day('from'), to: day('to') };
}

/**
 * Ngày trên ô lọc là ngày ĐỊA PHƯƠNG (cùng múi giờ với cột Thời điểm). `to` lấy tới hết ngày: `YYYY-MM-DD` trần
 * làm cận trên sẽ loại sạch bản ghi của chính ngày đó.
 */
export function securityRequestFilter(f: SecurityFilter): Record<string, string> {
  const iso = (d: string, time: string) => {
    const t = new Date(`${d}T${time}`);
    return Number.isNaN(t.getTime()) ? '' : t.toISOString();
  };
  const body: Record<string, string> = {};
  if (f.q) body.q = f.q;
  if (f.type) body.type = f.type;
  const from = f.from ? iso(f.from, '00:00:00.000') : '';
  const to = f.to ? iso(f.to, '23:59:59.999') : '';
  if (from) body.createdFrom = from;
  if (to) body.createdTo = to;
  return body;
}

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONES: Record<string, Tone> = {
  // Thất bại / bị chặn
  step_up_failed: 'danger',
  verify_code_blocked: 'danger',
  oauth_autolink_blocked: 'danger',
  // Đáng để ý: gỡ lớp bảo vệ, đổi quyền, thiết bị lạ
  role_changed: 'warning',
  sessions_revoked: 'warning',
  totp_disabled: 'warning',
  passkey_removed: 'warning',
  new_device_alert: 'warning',
  verify_code_wrong: 'warning',
  account_deactivated: 'warning',
  account_deletion_scheduled: 'warning',
  data_exported: 'warning',
  // Thêm lớp bảo vệ / hoàn tất
  totp_enabled: 'success',
  passkey_added: 'success',
  email_verified: 'success',
  account_created: 'success',
  account_reactivated: 'success',
  // Đăng nhập
  login: 'info',
};

export const securityEventTone = (type: string): Tone => TONES[type] ?? 'neutral';
