// Bộ lọc của hai khu Nội dung neo trên URL (DATA_TABLE.md mục 8.1, CON1-d4): `/review` và `/content`. Giá trị lạ
// trong liên kết bị bỏ về mặc định - một liên kết gõ sai không được làm hỏng cả trang. Ghi ngược ra URL thì bỏ giá trị
// mặc định để liên kết gọn.
import { POST_STATUSES, type PostStatus } from './postStatus';

type Query = Record<string, string | string[] | undefined>;

const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');
const pick = <T extends string>(
  v: string | string[] | undefined,
  allowed: readonly T[],
  dflt: T
) => (allowed.includes(str(v) as T) ? (str(v) as T) : dflt);
/** Cùng trần 200 ký tự với `postListFilter` của content-service. */
const term = (v: string | string[] | undefined) => str(v).trim().slice(0, 200);

/** Hàng chờ duyệt: mặc định bài CHỜ DUYỆT (máy chủ cũng mặc định thế). */
export type ReviewFilter = { status: PostStatus; q: string };
export const REVIEW_DEFAULT: ReviewFilter = { status: 'PENDING', q: '' };

export function reviewFilterFromQuery(query: Query): ReviewFilter {
  return { status: pick(query.status, POST_STATUSES, 'PENDING'), q: term(query.q) };
}

export function reviewFilterToQuery(f: ReviewFilter): Record<string, string> {
  return { status: f.status === REVIEW_DEFAULT.status ? '' : f.status, q: f.q };
}

/** Kiểm duyệt nội dung: mặc định tài liệu đang hiện do Toà soạn AI (đã gỡ) sinh - lý do trang ra đời. */
export const KINDS = ['doc', 'post'] as const;
export const STATES = ['active', 'deleted'] as const;
export const ORIGINS = ['agent', 'human', 'all'] as const;
export type ModerationFilter = {
  kind: (typeof KINDS)[number];
  state: (typeof STATES)[number];
  origin: (typeof ORIGINS)[number];
};
export const MODERATION_DEFAULT: ModerationFilter = {
  kind: 'doc',
  state: 'active',
  origin: 'agent',
};

export function moderationFilterFromQuery(query: Query): ModerationFilter {
  return {
    kind: pick(query.kind, KINDS, MODERATION_DEFAULT.kind),
    state: pick(query.state, STATES, MODERATION_DEFAULT.state),
    origin: pick(query.origin, ORIGINS, MODERATION_DEFAULT.origin),
  };
}

export function moderationFilterToQuery(f: ModerationFilter): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ['kind', 'state', 'origin'] as const)
    out[k] = f[k] === MODERATION_DEFAULT[k] ? '' : f[k];
  return out;
}
