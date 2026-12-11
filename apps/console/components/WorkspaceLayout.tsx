import React, { useCallback, useRef } from 'react';
import { useSession, signIn } from '../lib/session';
import { MAIN_URL, Button, Icon, EmptyState } from '@tsumind/ui';
import { Layout } from './Layout';
import type { IconName } from '@tsumind/ui';
import { hasAtLeastRole } from '@tsumind/types';
import Seo from './Seo';

/**
 * Vỏ trang của vùng Studio (TDD 4.1, 8.1 - ED-03, UX1-a; CON1-d4): thanh tiêu đề dính (đường dẫn vụn + hành động)
 * + dải tab ngang của Studio + vùng làm việc.
 *
 * Bọc trong khung của trạm điều hành (CP3: Studio chạy ở console.tsumind.com). Thanh bên trái của console đã là
 * điều hướng chính, nên Studio KHÔNG vẽ thêm thanh bên thứ hai (hai cột menu cạnh nhau ăn mất vùng soạn - bỏ ở
 * CON1-d4); các mục con thành tab ngang dưới tiêu đề, chỉ ở trang cấp khu (trình soạn có `parent` thì không vẽ).
 *
 * Gác ở đây chỉ để dọn giao diện. Cổng quyền THẬT là `requireAuthor` của
 * content-service (đọc `User.role` trong DB, fail closed) - trang nhận 403 thì
 * truyền `denied` vào đây.
 */
export type StudioSection = 'overview' | 'posts' | 'docs' | 'media' | 'review';

type NavItem = {
  key: StudioSection;
  href: string;
  label: string;
  icon: IconName;
  /** Vai trò tối thiểu để HIỆN mục (giao diện - không phải cổng quyền). */
  min?: 'MODERATOR';
  /** Chưa có chức năng ⇒ vẽ "Sắp có" vô hiệu, không ẩn (PR-08). */
  soon?: string;
};

const NAV: NavItem[] = [
  { key: 'overview', href: '/studio', label: 'Tổng quan', icon: 'grid' },
  { key: 'posts', href: '/studio/posts', label: 'Bài viết', icon: 'edit' },
  { key: 'docs', href: '/studio/docs', label: 'Tài liệu', icon: 'book' },
  // Ảnh cần bucket công khai `tsudev-media` (TDD 22.1, SEC-05) - phase UX1-c.
  { key: 'media', href: '/studio/media', label: 'Ảnh', icon: 'image', soon: 'Sắp có' },
  // Hàng chờ chuyển sang /studio/review ở P7 (IA-03); tới lúc đó trỏ trang duyệt bài của console.
  {
    key: 'review',
    href: '/review',
    label: 'Hàng chờ duyệt',
    icon: 'check-circle',
    min: 'MODERATOR',
  },
];

type Props = {
  section: StudioSection;
  /** Tiêu đề trang (h1) và `<title>`. */
  title: string;
  /** Đường dẫn của trang cho `Seo` (noindex). */
  path: string;
  /** Mục cha ở đường dẫn vụn, ví dụ Bài viết khi đang ở trình soạn. */
  parent?: { label: string; href: string };
  /** Nút ở thanh tiêu đề dính (bên phải). */
  actions?: React.ReactNode;
  /** Dòng phụ dưới tiêu đề (trạng thái lưu, nhãn). */
  meta?: React.ReactNode;
  /** Backend trả 403 - vẽ trạng thái thiếu quyền thay nội dung. */
  denied?: boolean;
  children: React.ReactNode;
};

export function WorkspaceLayout({
  section,
  title,
  path,
  parent,
  actions,
  meta,
  denied,
  children,
}: Props) {
  const { data: session, status } = useSession();
  // Chiều cao thanh tiêu đề dính đổi theo bề rộng (hành động xuống dòng) - đặt
  // thành biến CSS trên vùng nội dung để thanh công cụ trình soạn dính NGAY dưới
  // nó (`.tsu-editor-toolbar`). Ghi thẳng style: không cần vẽ lại React.
  // Callback ref, KHÔNG useEffect([]): thanh được dựng lại khi phiên nạp xong (cây
  // khác nhau trước/sau đăng nhập) - effect một lần theo dõi nút DOM đã gỡ, biến
  // đứng ở chiều cao cũ và thanh công cụ chui dưới thanh tiêu đề (đo 25/11/2026).
  const roRef = useRef<ResizeObserver | null>(null);
  const barRef = useCallback((bar: HTMLDivElement | null) => {
    roRef.current?.disconnect();
    roRef.current = null;
    const host = bar?.parentElement;
    if (!bar || !host || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() =>
      host.style.setProperty('--studio-bar-h', `${bar.offsetHeight}px`)
    );
    ro.observe(bar);
    roRef.current = ro;
  }, []);
  const role = (session?.user as { role?: string } | undefined)?.role;
  const nav = NAV.filter((n) => !n.min || hasAtLeastRole(role, n.min));

  let body: React.ReactNode = children;
  if (status === 'loading') {
    body = (
      <div className="grid gap-3" role="status" aria-label="Đang tải">
        <div className="h-24 rounded-lg bg-subtle animate-pulse" />
        <div className="h-48 rounded-lg bg-subtle animate-pulse" />
      </div>
    );
  } else if (!session) {
    body = (
      <div className="max-w-md mx-auto py-12 text-center">
        <p className="text-fg-muted mb-4">Cần đăng nhập bằng tài khoản có quyền đăng bài.</p>
        <Button onClick={() => signIn()}>Đăng nhập</Button>
      </div>
    );
  } else if (denied) {
    body = (
      <EmptyState
        icon="lock"
        title="Chưa có quyền vào Studio"
        explain="Studio dành cho tài khoản có vai trò Đăng bài trở lên. Liên hệ quản trị viên nếu bạn cần quyền này."
        action={{ label: 'Về trang chủ', href: MAIN_URL }}
      />
    );
  }

  const tabs = parent ? null : (
    <nav aria-label="Studio" className="-mx-4 mb-5 overflow-x-auto border-b border-line px-4">
      <ul className="flex gap-1">
        {nav.map((n) => {
          const on = n.key === section;
          const base =
            'flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors';
          return (
            <li key={n.key}>
              {n.soon ? (
                <span
                  aria-disabled="true"
                  title={`${n.label} - ${n.soon}`}
                  className={`${base} cursor-not-allowed border-transparent text-fg-muted`}
                >
                  <Icon name={n.icon} size={16} />
                  {n.label}
                  <span className="text-xs">· {n.soon}</span>
                </span>
              ) : (
                <a
                  href={n.href}
                  aria-current={on ? 'page' : undefined}
                  className={`${base} ${
                    on
                      ? 'border-primary font-medium text-fg'
                      : 'border-transparent text-fg-secondary hover:border-line-strong hover:text-fg'
                  }`}
                >
                  <span className={on ? 'text-primary' : ''}>
                    <Icon name={n.icon} size={16} />
                  </span>
                  {n.label}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <Layout bare>
      <Seo title={`${title} - Studio`} path={path} noindex />
      <div className="mx-auto max-w-6xl px-4 pb-8">
        {/* Thanh tiêu đề DÍNH ngay dưới thanh trên của console (h-14): hành động chính luôn trong tầm tay khi cuộn
            bài dài (ED-04). Cao đổi theo bề rộng ⇒ đo vào `--studio-bar-h` cho thanh công cụ trình soạn. */}
        <div
          ref={barRef}
          className="sticky top-14 z-30 -mx-4 mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 pb-4 pt-6 backdrop-blur-md"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bg-base) 88%, transparent)' }}
        >
          <div className="min-w-0">
            <nav
              aria-label="Vị trí"
              className="mb-1 text-xs font-medium uppercase tracking-wide text-fg-muted"
            >
              <a href="/studio" className="hover:text-fg">
                Studio
              </a>
              {parent && (
                <>
                  <span aria-hidden="true"> / </span>
                  <a href={parent.href} className="hover:text-fg">
                    {parent.label}
                  </a>
                </>
              )}
            </nav>
            <h1 className="truncate text-2xl font-semibold text-fg">{title}</h1>
            {meta && <div className="mt-0.5 text-xs text-fg-muted">{meta}</div>}
          </div>
          {actions && session && !denied && (
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          )}
        </div>
        {session && !denied && tabs}
        {body}
      </div>
    </Layout>
  );
}
