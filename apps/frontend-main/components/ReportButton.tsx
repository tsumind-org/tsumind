import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Icon } from '@tsumind/ui';

import type { ReportTargetType } from './ReportDialog';

// Hộp thoại nạp ĐỘNG khi bấm lần đầu: trang đọc không gánh thêm JS (ngân sách `budget:js`).
const ReportDialog = dynamic(() => import('./ReportDialog'), { ssr: false });

/**
 * Nút "Báo cáo nội dung" (Phase BCND). Là liên kết `/rules#bao-cao` thật: không có JavaScript (hoặc chưa nạp xong)
 * người đọc vẫn tới được quy trình ở /rules. Có JavaScript thì bấm mở hộp thoại nổi.
 */
export default function ReportButton({
  targetType,
  targetSlug,
  targetTitle,
}: {
  targetType: ReportTargetType;
  targetSlug: string;
  targetTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <a
        href="/rules#bao-cao"
        className="inline-flex items-center gap-1 text-link hover:underline"
        onClick={(e) => {
          e.preventDefault();
          setLoaded(true);
          setOpen(true);
        }}
      >
        <Icon name="flag" size={14} />
        Báo cáo nội dung
      </a>
      {loaded && (
        <ReportDialog
          open={open}
          onClose={() => setOpen(false)}
          targetType={targetType}
          targetSlug={targetSlug}
          targetTitle={targetTitle}
        />
      )}
    </>
  );
}
