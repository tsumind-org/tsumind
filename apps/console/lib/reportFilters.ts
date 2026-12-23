// Hàng chờ báo cáo nội dung (Phase BCND, ADR-0009): bộ lọc neo trên URL (DATA_TABLE.md mục 8.1). Giá trị lạ trong liên kết bị bỏ
// về mặc định; ghi ngược ra URL thì bỏ giá trị mặc định để liên kết gọn.

type Query = Record<string, string | string[] | undefined>;

export const REPORT_STATUSES = ['MOI', 'DANG_XU_LY', 'DA_XU_LY', 'BAC_BO'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_REASONS = [
  'SPAM',
  'SAI_SU_THAT',
  'VI_PHAM_BAN_QUYEN',
  'NOI_DUNG_DOC_HAI',
  'LUA_DAO',
  'DU_LIEU_CA_NHAN',
  'KHAC',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_TARGETS = ['POST', 'DOC', 'PROJECT', 'APP', 'PROFILE'] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export const STATUS_LABEL: Record<ReportStatus, string> = {
  MOI: 'Mới',
  DANG_XU_LY: 'Đang xử lý',
  DA_XU_LY: 'Đã xử lý',
  BAC_BO: 'Bác bỏ',
};

export const STATUS_TONE: Record<ReportStatus, 'warning' | 'info' | 'success' | 'neutral'> = {
  MOI: 'warning',
  DANG_XU_LY: 'info',
  DA_XU_LY: 'success',
  BAC_BO: 'neutral',
};

export const REASON_LABEL: Record<ReportReason, string> = {
  SPAM: 'Spam hoặc quảng cáo',
  SAI_SU_THAT: 'Sai sự thật',
  VI_PHAM_BAN_QUYEN: 'Vi phạm bản quyền',
  NOI_DUNG_DOC_HAI: 'Nội dung độc hại',
  LUA_DAO: 'Lừa đảo',
  DU_LIEU_CA_NHAN: 'Lộ dữ liệu cá nhân',
  KHAC: 'Lý do khác',
};

export const TARGET_LABEL: Record<ReportTarget, string> = {
  POST: 'Bài viết',
  DOC: 'Tài liệu',
  PROJECT: 'Dự án',
  APP: 'Ứng dụng',
  PROFILE: 'Hồ sơ',
};

/** Trạng thái đã đóng: bắt buộc ghi chú khi chuyển tới (máy chủ cũng kiểm). */
export const isClosed = (s: ReportStatus): boolean => s === 'DA_XU_LY' || s === 'BAC_BO';

export type ReportFilter = {
  status: ReportStatus;
  reason: ReportReason | '';
  targetType: ReportTarget | '';
  q: string;
};
export const REPORT_DEFAULT: ReportFilter = { status: 'MOI', reason: '', targetType: '', q: '' };

const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');
const pick = <T extends string>(
  v: string | string[] | undefined,
  allowed: readonly T[],
  dflt: T
) => (allowed.includes(str(v) as T) ? (str(v) as T) : dflt);

export function reportFilterFromQuery(query: Query): ReportFilter {
  return {
    status: pick(query.status, REPORT_STATUSES, 'MOI'),
    reason: pick<ReportReason | ''>(query.reason, [...REPORT_REASONS, ''], ''),
    targetType: pick<ReportTarget | ''>(query.targetType, [...REPORT_TARGETS, ''], ''),
    q: str(query.q).trim().slice(0, 100),
  };
}

export function reportFilterToQuery(f: ReportFilter): Record<string, string> {
  return {
    status: f.status === REPORT_DEFAULT.status ? '' : f.status,
    reason: f.reason,
    targetType: f.targetType,
    q: f.q,
  };
}

/** Đường dẫn công khai của đích (nối với MAIN_URL). Bài viết, tài liệu không còn trang (gỡ 24/12/2026) ⇒ `null`. */
export function targetPath(type: ReportTarget, slug: string): string | null {
  const s = encodeURIComponent(slug);
  switch (type) {
    case 'POST':
    case 'DOC':
      return null;
    case 'PROJECT':
      return `/projects/${s}`;
    case 'APP':
      return `/apps/${s}`;
    case 'PROFILE':
      return `/people/${s}`;
  }
}
