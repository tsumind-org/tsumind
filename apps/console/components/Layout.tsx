import React from 'react';
import { Container } from '@tsumind/ui';

import { ConsoleLayout } from './ConsoleLayout';

/**
 * Khung trang điều hành. `bare` = trang tự lo bề rộng/lề. Đường dẫn vụn `Tổng quan › <khu>` nằm ở thanh trên của
 * `ConsoleLayout` (CON1-a), lấy từ bảng `lib/areas.ts`. Tiêu đề do `Seo` của từng trang
 * đặt; mỗi trang đúng MỘT `h1` (F-P1-10).
 */
export function Layout({ bare, children }: { bare?: boolean; children: React.ReactNode }) {
  return (
    <ConsoleLayout>
      {bare ? children : <Container className="py-8">{children}</Container>}
    </ConsoleLayout>
  );
}
