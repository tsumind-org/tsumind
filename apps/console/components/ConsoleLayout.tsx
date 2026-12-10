import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Drawer, Icon, Logo, ThemeToggle } from '@tsumind/ui';
import type { IconName } from '@tsumind/ui';

import { areaFor, areasFor, groupedAreasFor } from '../lib/areas';
import { useViewer } from '../lib/session';
import { AccountMenu } from './AccountMenu';
import { QuickJump } from './QuickJump';

/**
 * Khung trang của trạm điều hành - bố cục THANH BÊN TRÁI kiểu bảng điều khiển (CON1-a, chủ dự án chốt 10/12/2026;
 * trước đó 9 mục menu nằm ngang). CỐ Ý không dùng `Layout`/`SiteHeader` của `@tsumind/ui`: hai thành phần đó gọi
 * `useSession()` (NextAuth chạy ở tsumind.com, không ở đây) và mang menu công khai.
 *
 * - Thanh bên gom khu theo nhóm từ `lib/areas.ts`; mục đang mở có nền nhấn + vạch xanh.
 * - Thu gọn còn icon: nhớ ở localStorage `tsu-console-nav`, script chống nháy ở `_document.tsx` đặt
 *   `data-nav="thu"` trên `<html>` TRƯỚC khi vẽ ⇒ CSS (globals.css `.tsu-cnav`) quyết định bề rộng, không đợi React.
 * - Dưới 1024px: thanh bên ẩn, nút menu ở thanh trên mở ngăn kéo (`Drawer` dùng chung: bẫy focus, Esc đóng).
 * - Bộ chọn chế độ ở chân trang cạnh `© TsuMIND` như toàn hệ.
 */
const NAV_KEY = 'tsu-console-nav';
const NAV_EVENT = 'tsu-console-nav';

const subscribe = (cb: () => void) => {
  window.addEventListener(NAV_EVENT, cb);
  return () => window.removeEventListener(NAV_EVENT, cb);
};
const collapsedNow = () => document.documentElement.getAttribute('data-nav') === 'thu';

function setCollapsed(v: boolean) {
  if (v) document.documentElement.setAttribute('data-nav', 'thu');
  else document.documentElement.removeAttribute('data-nav');
  try {
    if (v) localStorage.setItem(NAV_KEY, 'thu');
    else localStorage.removeItem(NAV_KEY);
  } catch {
    // Chế độ riêng tư chặn localStorage - vẫn thu gọn trong phiên.
  }
  window.dispatchEvent(new Event(NAV_EVENT));
}

type NavItem = { href: string; label: string; icon: IconName };
const HOME: NavItem = { href: '/', label: 'Tổng quan', icon: 'home' };

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-current={active ? 'page' : undefined}
      onClick={onNavigate}
      className={`tsu-cnav-link relative flex items-center gap-3 rounded-md px-3 py-2 text-sm ${
        active
          ? 'bg-hovered font-medium text-fg before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary'
          : 'text-fg-secondary hover:bg-hovered hover:text-fg'
      }`}
    >
      <span className="shrink-0">
        <Icon name={item.icon} size={18} />
      </span>
      <span className="tsu-cnav-label truncate">{item.label}</span>
    </Link>
  );
}

function NavTree({ role, onNavigate }: { role: string | undefined; onNavigate?: () => void }) {
  const { pathname } = useRouter();
  const current = areaFor(pathname);
  return (
    <div className="flex flex-col gap-4">
      <NavLink item={HOME} active={pathname === '/'} onNavigate={onNavigate} />
      {groupedAreasFor(role).map(({ group, areas }) => (
        <div key={group} role="group" aria-label={group}>
          <p className="tsu-cnav-label mb-1 px-3 text-xs font-medium uppercase tracking-wide text-fg-muted">
            {group}
          </p>
          <div className="flex flex-col gap-0.5">
            {areas.map((a) => (
              <NavLink
                key={a.href}
                item={a}
                active={current?.href === a.href}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Breadcrumb() {
  const { pathname } = useRouter();
  const area = areaFor(pathname);
  return (
    <nav aria-label="Đường dẫn" className="hidden min-w-0 text-sm text-fg-muted md:block">
      <ol className="flex items-center gap-1.5">
        <li>
          {area ? (
            <Link href="/" className="hover:text-fg hover:underline">
              Tổng quan
            </Link>
          ) : (
            <span aria-current="page" className="text-fg-secondary">
              Tổng quan
            </span>
          )}
        </li>
        {area && (
          <>
            <li aria-hidden="true">›</li>
            <li aria-current="page" className="truncate text-fg-secondary">
              {area.label}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}

export function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const viewer = useViewer();
  const [drawer, setDrawer] = useState(false);
  const collapsed = useSyncExternalStore(subscribe, collapsedNow, () => false);
  const jump = [{ ...HOME, desc: 'Trang đầu của trạm điều hành.' }, ...areasFor(viewer?.role)];

  return (
    <div className="tsu-console flex min-h-screen font-sans text-fg">
      <aside
        aria-label="Điều hướng điều hành"
        className="tsu-cnav sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line lg:flex"
      >
        <Link
          href="/"
          className="flex h-14 items-center gap-2 border-b border-line px-4 font-semibold text-fg"
        >
          <Logo variant="mark" size={26} />
          <span className="tsu-cnav-label whitespace-nowrap">
            TsuMIND <span className="text-fg-muted">console</span>
          </span>
        </Link>
        <nav aria-label="Điều hành" className="flex-1 overflow-y-auto px-2 py-4">
          <NavTree role={viewer?.role} />
        </nav>
        <div className="border-t border-line p-2">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-pressed={collapsed}
            title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            className="tsu-cnav-link flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-fg-secondary hover:bg-hovered hover:text-fg"
          >
            <span className="tsu-cnav-chevron shrink-0">
              <Icon name="chevron-left" size={18} />
            </span>
            <span className="tsu-cnav-label">Thu gọn thanh bên</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line px-4 backdrop-blur-md"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bg-base) 82%, transparent)' }}
        >
          <button
            type="button"
            onClick={() => setDrawer(true)}
            aria-expanded={drawer}
            aria-controls="tsu-console-drawer"
            className="rounded-md p-2 text-fg-secondary hover:bg-hovered hover:text-fg lg:hidden"
          >
            <Icon name="menu" size={20} label="Mở menu điều hành" />
          </button>
          <Link href="/" className="flex items-center gap-2 lg:hidden" aria-label="Tổng quan">
            <Logo variant="mark" size={26} />
          </Link>
          <Breadcrumb />
          <div className="ml-auto flex min-w-0 items-center gap-3">
            {viewer && <QuickJump items={jump} />}
            {viewer ? (
              <AccountMenu viewer={viewer} />
            ) : (
              <a href="/login" className="text-sm text-fg-secondary hover:text-fg">
                Đăng nhập
              </a>
            )}
          </div>
        </header>

        <main id="main-content" className="flex-1">
          {children}
        </main>

        <footer className="border-t border-line px-4 py-4 text-sm text-fg-muted">
          <div className="flex items-center justify-between gap-4">
            <span>© TsuMIND · Trạm điều hành</span>
            <ThemeToggle />
          </div>
        </footer>
      </div>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        id="tsu-console-drawer"
        title="Điều hành"
        side="left"
      >
        <nav aria-label="Điều hành (di động)" className="tsu-cnav-drawer">
          <NavTree role={viewer?.role} onNavigate={() => setDrawer(false)} />
        </nav>
      </Drawer>
    </div>
  );
}
