import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from '@tsumind/ui';

import { areaFor } from '../lib/areas';
import { ConsoleLayout } from './ConsoleLayout';

/**
 * Đường dẫn vụn của khu điều hành (AD-02): `Tổng quan › <khu>` lấy từ bảng `lib/areas.ts`, nên trang mới thêm vào
 * bảng tự có. Trang ngoài bảng (Tổng quan) không vẽ gì.
 */
export function AreaBreadcrumb() {
  const { pathname } = useRouter();
  const area = areaFor(pathname);
  if (!area) return null;
  return (
    <nav aria-label="Đường dẫn" className="mb-4 text-sm text-fg-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/" className="hover:text-fg hover:underline">
            Tổng quan
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li aria-current="page" className="text-fg-secondary">
          {area.label}
        </li>
      </ol>
    </nav>
  );
}

/**
 * Khung trang điều hành. `bare` = trang tự lo bề rộng/lề (và tự lo đường dẫn vụn). Tiêu đề do `Seo` của từng trang
 * đặt; mỗi trang đúng MỘT `h1` (F-P1-10).
 */
export function Layout({ bare, children }: { bare?: boolean; children: React.ReactNode }) {
  return (
    <ConsoleLayout>
      {bare ? (
        children
      ) : (
        <Container className="py-8">
          <AreaBreadcrumb />
          {children}
        </Container>
      )}
    </ConsoleLayout>
  );
}
