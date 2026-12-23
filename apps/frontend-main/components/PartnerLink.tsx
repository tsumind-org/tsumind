import React from 'react';
import { partnerPath } from '../lib/hopTac';

/** Nút "Liên hệ hợp tác" cạnh nút Website của mỗi sản phẩm (chủ dự án 23/12/2026). Trang trong site nên mở cùng tab. */
export default function PartnerLink({ id, name }: { id: string; name: string }) {
  return (
    <a
      href={partnerPath(id)}
      className="inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg transition-colors hover:border-line-control hover:bg-hovered"
    >
      Liên hệ hợp tác
      <span className="sr-only"> về {name}</span>
    </a>
  );
}
