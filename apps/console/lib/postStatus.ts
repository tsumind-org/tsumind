import type { BadgeTone } from '@tsumind/ui';

/** Trạng thái bài (P2) - khớp enum `PostStatus` của schema, nhãn tiếng Việt cho mọi trang CMS. */
export type PostStatus = 'DRAFT' | 'PENDING' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';

export const POST_STATUSES: PostStatus[] = [
  'DRAFT',
  'PENDING',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
];

export const STATUS_LABEL: Record<PostStatus, { text: string; tone: BadgeTone }> = {
  DRAFT: { text: 'Bản nháp', tone: 'neutral' },
  PENDING: { text: 'Chờ duyệt', tone: 'warning' },
  SCHEDULED: { text: 'Đã hẹn giờ', tone: 'info' },
  PUBLISHED: { text: 'Đã đăng', tone: 'success' },
  ARCHIVED: { text: 'Lưu trữ', tone: 'outline' },
};

/** Sắc của `StatusBadge` (console, CON1-d4) - chỉ năm sắc trạng thái, nên "Lưu trữ" (outline) về trung tính. */
export const STATUS_BADGE_TONE: Record<PostStatus, 'success' | 'warning' | 'info' | 'neutral'> = {
  DRAFT: 'neutral',
  PENDING: 'warning',
  SCHEDULED: 'info',
  PUBLISHED: 'success',
  ARCHIVED: 'neutral',
};
