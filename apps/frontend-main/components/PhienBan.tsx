import React from 'react';
import { formatDateVN } from '../lib/format';
import type { PhienBan as Ban } from '../lib/phienBan';

/** "v26.12.2403 · 24/12/2026". Thiếu dữ liệu thì không vẽ gì - không có chỗ trống hay "chưa rõ". */
export default function PhienBan({ ban, className = '' }: { ban?: Ban; className?: string }) {
  if (!ban) return null;
  return (
    <p className={`text-xs text-fg-muted ${className}`}>
      <span className="sr-only">Phiên bản </span>
      <span className="font-mono">v{ban.version}</span>
      {ban.date && (
        <>
          {' · '}
          <time dateTime={ban.date}>{formatDateVN(ban.date)}</time>
        </>
      )}
    </p>
  );
}
