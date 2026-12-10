import React from 'react';

/**
 * Tiêu đề trang console (CON1-c): một h1 DUY NHẤT mỗi trang + mô tả ngắn + vùng nút hành động bên phải.
 * Dưới 640px nút xuống hàng dưới tiêu đề (không ép cùng hàng làm tiêu đề bị cắt).
 */
export type PageHeaderProps = {
  title: React.ReactNode;
  /** Dòng nhỏ phía trên tiêu đề - thường là vai trò được vào khu này ("Chủ sở hữu"). */
  eyebrow?: React.ReactNode;
  description?: React.ReactNode;
  /** Nút hành động (Làm mới, Tạo mới...). Nút chính đặt CUỐI để nằm sát mép phải. */
  actions?: React.ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  eyebrow,
  description,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <header
      className={`mb-6 flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-fg-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold text-fg">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-prose text-sm text-fg-secondary">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
