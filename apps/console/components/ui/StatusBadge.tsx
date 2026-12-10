import React from 'react';
import { Badge, Icon, type IconName } from '@tsumind/ui';

/**
 * Nhãn trạng thái của console (CON1-c): màu lấy từ cặp token `--<trạng thái>-tint`/`-ink` qua `Badge` (đạt AA ở
 * cả Sáng/Tối, `contrast.test.ts` canh) và LUÔN kèm icon riêng theo sắc - màu không được đứng một mình mang nghĩa
 * (ACCESSIBILITY.md, Badge.tsx).
 */
export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const STATUS_ICON: Record<StatusTone, IconName> = {
  success: 'check-circle',
  warning: 'warning',
  danger: 'x-circle',
  info: 'info',
  neutral: 'dot',
};

export type StatusBadgeProps = {
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
};

export function StatusBadge({ tone, children, className = '' }: StatusBadgeProps) {
  return (
    <Badge tone={tone} className={className} icon={<Icon name={STATUS_ICON[tone]} size={12} />}>
      {children}
    </Badge>
  );
}
