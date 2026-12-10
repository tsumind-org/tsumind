import React, { useId } from 'react';
import Link from 'next/link';
import { Card, Icon, type IconName } from '@tsumind/ui';

/**
 * Thẻ có đầu (tiêu đề + nút) và thân - khối dựng cơ bản của mọi khu console (CON1-c). Có tiêu đề thì thẻ là
 * `<section aria-labelledby>` để trình đọc màn hình nhảy theo vùng được.
 */
export type PanelProps = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  /** Bỏ đệm thân - cho bảng dữ liệu chạm sát viền thẻ. */
  flush?: boolean;
  className?: string;
};

export function Panel({
  title,
  description,
  actions,
  children,
  flush = false,
  className = '',
}: PanelProps) {
  const headingId = useId();
  return (
    <Card
      as={title ? 'section' : 'div'}
      aria-labelledby={title ? headingId : undefined}
      className={`overflow-hidden ${className}`}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className="text-base font-semibold text-fg">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? '' : 'p-5'}>{children}</div>
    </Card>
  );
}

/**
 * Thẻ số liệu (cho Tổng quan CON1-b). `value === null` nghĩa là KHÔNG đọc được - hiện "-" kèm chữ, không bao
 * giờ hiện 0: số 0 giả là đúng lỗi "trang 200 rỗng" của repo này (CLAUDE.md, §0.7).
 */
export type StatCardProps = {
  label: string;
  value: number | string | null;
  hint?: React.ReactNode;
  icon?: IconName;
  /** Có thì cả thẻ là liên kết tới khu chi tiết. */
  href?: string;
};

export function StatCard({ label, value, hint, icon, href }: StatCardProps) {
  const shown =
    value === null ? '-' : typeof value === 'number' ? value.toLocaleString('vi-VN') : value;
  const body = (
    <>
      <div className="flex items-center justify-between gap-2 text-sm text-fg-secondary">
        <span>{label}</span>
        {icon && <Icon name={icon} size={16} />}
      </div>
      <p className="mt-2 font-mono text-3xl font-semibold text-fg tabular-nums">{shown}</p>
      <p className="mt-1 text-xs text-fg-muted">
        {value === null ? 'Không đọc được số liệu' : hint}
      </p>
    </>
  );
  if (href)
    return (
      <Card
        as={Link}
        href={href}
        hover
        className="block p-5 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {body}
      </Card>
    );
  return <Card className="p-5">{body}</Card>;
}
