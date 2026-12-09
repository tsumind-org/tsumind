import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { Logo } from './Logo';
import { Avatar } from './Avatar';
import { hasAtLeastRole, isRole, ROLE_LABEL } from '@tsumind/types';
import { saveAuthHint } from '../lib/authHint';
import { TsuBadge } from './TsuBadge';
import type { TsuBadgeValue } from './TsuBadge';
import { fetchOwnStatus, readBadgeCache, writeBadgeCache } from '../lib/badgeCache';
import { setProEntitled } from '../lib/proTheme';
import { CONSOLE_URL, ID_URL } from '../lib/siteUrls';
import { useNavBase, withBase } from '../lib/navBase';
import { useDisclosure } from '../lib/useDisclosure';
import { EcosystemMenu } from './EcosystemMenu';
import { Drawer } from './Drawer';
import { ECOSYSTEM_APPS, ECO_CATEGORY_LABEL, ECO_GAMES } from '../lib/ecosystem';
import type { EcoCategory } from '../lib/ecosystem';

// Bảng lệnh nạp LƯỜI (TDD v2 PF-02): chunk riêng, chỉ tải khi người dùng mở lần đầu ⇒ JS tải ban đầu không tăng.
// `packages/ui` không phụ thuộc `next/dynamic`; `React.lazy` + `import()` cho webpack của Next tách chunk như nhau.
const CommandPalette = lazy(() =>
  import('./CommandPalette').then((m) => ({ default: m.CommandPalette }))
);

/** Phím tắt mở bảng lệnh không bắt khi đang gõ (ô nhập, vùng soạn thảo - trình soạn có `/` riêng). */
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
// Site chính dùng href tương đối. App ở origin khác (cổng `id.`) đặt `navBase` (prop hoặc `NavBaseProvider`)
// ⇒ mọi đường của site chính thành URL tuyệt đối (phiếu 20261203-LO1, lib/navBase.tsx).
type NavItem = {
  key: string;
  path: string;
  label: string;
};

const NAV: NavItem[] = [
  // "Trang chủ" rời menu từ UX3-a 5.2a (F-08, TDD v2 mục 6.2): logo đã là lối về. "Hệ sinh thái" là mega-menu
  // (`EcosystemMenu`) đứng TRƯỚC các mục dưới đây, không phải một mục NAV.
  // Danh bạ app của hệ sinh thái (website riêng, winget) - kiểu winstall.app.
  { key: 'apps', path: '/apps', label: 'Ứng dụng' },
  // "Dự án" (/projects) gỡ khỏi menu 13/11/2026: danh sách đó trống trên production
  // và mọi app thật nằm ở /apps. /projects tự chuyển về /apps khi trống.
  { key: 'blog', path: '/blog', label: 'Blog' },
  { key: 'docs', path: '/docs', label: 'Tài liệu' },
  // "Viết bài" (/author) RỜI menu công khai từ UX1-a (F-08): lối vào Studio nằm ở
  // menu tài khoản - xem `canAuthor` bên dưới.
];

// Trang truyền `active` theo đường dẫn ('/blog') hoặc theo khoá ('home').
const isActive = (n: NavItem, active: string) => active === n.key || active === n.path;

type SiteHeaderProps = {
  active?: string;
  /** Gốc URL của site chính khi header vẽ ở origin khác; bỏ trống = theo `NavBaseProvider` (mặc định tương đối). */
  navBase?: string;
};

export const SiteHeader = ({ active = '/', navBase }: SiteHeaderProps) => {
  const base = useNavBase(navBase);
  const to = (path: string) => withBase(base, path);
  const { data: session, status } = useSession();
  // ⚠️ Vai trò lấy từ PHIÊN (token.role chỉ ghi ở lần đăng nhập đầu). Chỉ để dọn
  // giao diện, không phải cổng quyền.
  const role = (session?.user as { role?: string } | undefined)?.role;
  const canAuthor = hasAtLeastRole(role, 'AUTHOR');
  // Lối vào Trạm điều hành: MODERATOR+ (khu thấp nhất sau Studio là `/review`, MODERATOR - apps/console/lib/areas.ts).
  const canConsole = hasAtLeastRole(role, 'MODERATOR');
  const roleLabel = isRole(role) ? ROLE_LABEL[role] : '';
  // Tên hiển thị = username (callback `session` của next-auth). KHÔNG lùi về email: header không lộ email (TDD 6.4).
  const userName = session?.user?.name || '';
  // `loading` = HTML dựng sẵn + khoảng chờ /api/auth/session. Lúc đó vẽ CẢ HAI biến
  // thể; CSS (globals.css, theo `data-auth` do script ở _document.tsx đặt trước lần
  // vẽ đầu) ẩn biến thể sai. Trước 13/11/2026 nhánh này vẽ nút "Đăng nhập" cho người
  // ĐÃ đăng nhập ở mọi lần tải trang - xem lib/authHint.ts.
  const pending = status === 'loading';
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const closeMenu = useCallback(() => setOpen(false), []);
  const closePalette = useCallback(() => setPalette(false), []);

  // Ctrl/⌘+K mở bảng lệnh ở mọi nơi (kể cả trong ô nhập - đó là quy ước của mọi bảng lệnh); `/` chỉ khi KHÔNG gõ.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.altKey) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(false);
        setPalette((v) => !v);
      } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !isTyping(e.target)) {
        e.preventDefault();
        setOpen(false);
        setPalette(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Nút tìm là liên kết THẬT tới /search (chạy khi JavaScript chưa tải, chuột giữa mở tab); có JS thì mở bảng lệnh.
  const openPalette = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setOpen(false);
    setPalette(true);
  };

  // Ghi gợi ý cho lần tải trang SAU, chỉ khi phiên đã rõ (không xoá lúc loading).
  useEffect(() => {
    if (status === 'authenticated') saveAuthHint({ n: userName, ...(canAuthor ? { a: 1 } : {}) });
    else if (status === 'unauthenticated') saveAuthHint(null);
  }, [status, userName, canAuthor]);

  // Huy hiệu Pro/Ủng hộ cạnh tên (PRODUCT_POLICY 4.1): bộ đệm 10 phút, hết hạn mới hỏi lại.
  const [badge, setBadge] = useState<TsuBadgeValue | null>(null);
  useEffect(() => {
    if (status !== 'authenticated' || !userName) return;
    const cached = readBadgeCache(userName);
    const ac = new AbortController();
    Promise.resolve().then(async () => {
      if (cached) return setBadge(cached);
      const { badge: b, proActive } = await fetchOwnStatus(ac.signal);
      if (ac.signal.aborted) return;
      // Chủ đề giao diện Pro (Q2) theo quyền lợi: chỉ áp khi máy chủ nói CÓ Pro; nói không ⇒ thôi
      // áp (lựa chọn vẫn nhớ). Lỗi mạng (`null`) không đổi gì.
      if (proActive !== null) setProEntitled(proActive);
      writeBadgeCache(userName, b);
      setBadge(b);
    });
    return () => ac.abort();
  }, [status, userName]);

  const logout = () => {
    writeBadgeCache('', null);
    saveAuthHint(null);
    setProEntitled(false);
    signOut();
  };

  return (
    // Kiểu supabase.com: header CÙNG NỀN với trang (kính mờ trên --bg-base), chỉ một
    // đường hairline ở mép dưới - không dải màu, không vạch chuyển sắc, để trang
    // liền một mạch từ đỉnh tới chân. Nút đổi giao diện nằm ở CHÂN TRANG (SiteFooter).
    <header
      className="tsu-site-header sticky top-0 z-40 border-b border-line backdrop-blur-md"
      style={{ backgroundColor: 'color-mix(in srgb, var(--bg-base) 82%, transparent)' }}
    >
      <a href="#main-content" className="skip-link">
        Bỏ qua tới nội dung
      </a>
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <a href={to('/')} className="shrink-0" aria-label="TsuMIND trang chủ">
            <Logo />
          </a>
          <nav className="hidden md:flex items-center gap-1" role="navigation" aria-label="Chính">
            <EcosystemMenu base={base} />
            {NAV.map((n) => (
              <a
                key={n.key}
                href={to(n.path)}
                aria-current={isActive(n, active) ? 'page' : undefined}
                className={`px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors duration-fast ${
                  isActive(n, active) ? 'text-fg' : 'text-fg-secondary hover:text-fg'
                }`}
              >
                {n.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Ô tìm cũ (chỉ ≥ xl, gõ thẳng) thay bằng nút mở bảng lệnh từ `md` (TDD v2 mục 6.2, F-P1-04). */}
          <a
            href={to('/search')}
            onClick={openPalette}
            aria-keyshortcuts="Control+K Meta+K /"
            className="hidden md:inline-flex items-center gap-2 h-8 pl-2.5 pr-1.5 rounded-md border border-line bg-surface text-sm text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
          >
            <SearchIcon />
            <span className="lg:w-24">Tìm…</span>
            <kbd className="hidden lg:inline rounded border border-line px-1.5 font-mono text-xs">
              Ctrl K
            </kbd>
          </a>
          <a
            href={to('/search')}
            onClick={openPalette}
            aria-label="Tìm kiếm"
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-md text-fg-secondary hover:bg-subtle hover:text-fg transition-colors"
          >
            <SearchIcon />
          </a>
          {(session || pending) && (
            <UserMenu
              pending={pending}
              name={userName}
              roleLabel={roleLabel}
              image={session?.user?.image || undefined}
              badge={session ? badge : null}
              canAuthor={canAuthor}
              canConsole={canConsole}
              onLogout={logout}
              base={base}
            />
          )}
          {(!session || pending) && (
            // Link chứ không phải nút gọi signIn(): /login là trang thật của cổng `id.` (CP4),
            // mở được bằng chuột giữa và chạy cả khi JavaScript chưa tải.
            <div className={`flex items-center gap-2${pending ? ' tsu-auth-out' : ''}`}>
              <a
                href={`${ID_URL}/login`}
                className="inline-flex items-center h-8 px-3 rounded-md border border-line-strong bg-surface text-sm font-medium text-fg transition-colors hover:border-line-control hover:bg-hovered"
              >
                Đăng nhập
              </a>
              <a
                href={to('/apps')}
                className="hidden sm:inline-flex items-center h-8 px-3 rounded-md border border-primary-hover bg-primary text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
              >
                Tải ứng dụng
              </a>
            </div>
          )}
          <button
            type="button"
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-md text-fg-secondary hover:bg-subtle hover:text-fg transition-colors"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="tsu-mobile-nav"
            onClick={() => setOpen(true)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Menu di động: Drawer trái có bẫy focus (TDD v2 mục 6.6, UI-06, MD-05). Nhãn nav khác nav chính. */}
      <Drawer open={open} onClose={closeMenu} id="tsu-mobile-nav" title="Menu">
        <nav aria-label="Chính - di động">
          <MobileEcosystem to={to} />
          {NAV.map((n) => (
            <a
              key={n.key}
              href={to(n.path)}
              aria-current={isActive(n, active) ? 'page' : undefined}
              className="block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle"
            >
              {n.label}
            </a>
          ))}
          {/*
            Ô tìm kiếm ở thanh trên chỉ hiện từ breakpoint `xl` vì thanh đó đã
            chật. Không có mục này thì máy điện thoại KHÔNG có lối nào tới
            /search - và đợt 26/08/2026 vừa gỡ thanh thẻ khỏi /blog, tức là gỡ
            luôn đường duyệt theo thẻ mà người dùng hẹp màn hình đang dùng.
          */}
          <a
            href={to('/search')}
            className="block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle"
          >
            Tìm kiếm
          </a>
          {/*
            Trên màn hình hẹp, tên người dùng ở thanh trên bị ẩn (lg:inline), nên
            hai mục này là lối vào DUY NHẤT tới trang tài khoản. Thiếu chúng thì
            người dùng điện thoại không có đường nào tới đó.
          */}
          {(session || pending) && (
            <div className={`mt-1 border-t border-line pt-1${pending ? ' tsu-auth-in' : ''}`}>
              {/* Studio chỉ cho tài khoản đăng bài (AUTHOR+). Rõ phiên thì lọc thật;
                  đang loading thì vẽ và để CSS (`tsu-auth-author`, theo gợi ý) quyết
                  định. Giấu link để không hứa hão - KHÔNG phải bảo mật (cổng thật là
                  requireAuthor của content-service, đọc DB fail closed). */}
              {(canAuthor || pending) && (
                <a
                  href={`${CONSOLE_URL}/studio`}
                  className={`block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle${
                    pending ? ' tsu-auth-author' : ''
                  }`}
                >
                  Studio - viết bài
                </a>
              )}
              {canConsole && (
                <a
                  href={`${CONSOLE_URL}/`}
                  className="block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle"
                >
                  Quản trị
                </a>
              )}
              <a
                href={`${ID_URL}/settings/profile`}
                className="block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle"
              >
                Hồ sơ tài khoản
              </a>
              <a
                href={`${ID_URL}/settings/security`}
                className="block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle"
              >
                Bảo mật tài khoản
              </a>
              <a
                href={to('/settings/appearance')}
                className="block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle"
              >
                Giao diện
              </a>
              <a
                href={to('/settings/badge')}
                className="block px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle"
              >
                Huy hiệu &amp; Pro
              </a>
            </div>
          )}
        </nav>
      </Drawer>
      {palette && (
        <Suspense fallback={null}>
          <CommandPalette
            open={palette}
            onClose={closePalette}
            base={base}
            signedIn={!!session}
            canAuthor={canAuthor}
            canConsole={canConsole}
            onLogout={logout}
          />
        </Suspense>
      )}
    </header>
  );
};

type UserMenuProps = {
  pending: boolean;
  name: string;
  /** Vai trò bằng chữ (`ROLE_LABEL`). Email KHÔNG hiện ở đây - chỉ ở trang tài khoản (giảm lộ khi chia sẻ màn hình). */
  roleLabel: string;
  image?: string;
  badge?: TsuBadgeValue | null;
  canAuthor?: boolean;
  canConsole?: boolean;
  onLogout: () => void;
  base: string;
};

/**
 * Avatar + tên tài khoản là MỘT nút mở menu (chủ dự án yêu cầu 13/11/2026; bố cục TDD v2 mục 6.4 từ UX3-a 5.2a):
 * đầu menu là tên + `@username · vai trò bằng chữ` (KHÔNG email), rồi Studio (AUTHOR+) · Quản trị (MODERATOR+),
 * rồi Hồ sơ · Bảo mật · Giao diện · Huy hiệu, cuối cùng Đăng xuất. Trước 13/11 nút "Đăng xuất" nằm trần cạnh tên,
 * bấm nhầm một lần là mất phiên.
 *
 * Mẫu disclosure (`useDisclosure`), KHÔNG `role="menu"` - lý do ở `lib/useDisclosure.ts`. Esc trả focus về nút.
 * Mục theo vai trò đọc phiên - chỉ để dọn giao diện; cổng thật ở máy chủ (`@tsumind/auth`, đọc DB fail closed).
 *
 * Lúc `pending` (phiên chưa về) avatar là vòng tròn trơn và tên lấy từ gợi ý qua CSS
 * (`.tsu-user-name`) - không biết tên thật thì không chọn được biến thể avatar, và
 * vẽ sai một biến thể rồi đổi là đúng kiểu nháy mà authHint đi xoá.
 */
const UserMenu = ({
  pending,
  name,
  roleLabel,
  image,
  badge,
  canAuthor,
  canConsole,
  onLogout,
  base,
}: UserMenuProps) => {
  const to = (path: string) => withBase(base, path);
  const { open, toggle, box, btn, onBlur } = useDisclosure();

  const item =
    'flex w-full items-center gap-2.5 px-3 py-2 rounded-md text-sm text-fg-secondary text-left transition-colors hover:bg-hovered hover:text-fg';
  const sep = 'my-1 border-t border-line';

  return (
    <div ref={box} className={`relative${pending ? ' tsu-auth-in' : ''}`} onBlur={onBlur}>
      <button
        ref={btn}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="tsu-user-menu"
        onClick={toggle}
        className="inline-flex items-center gap-2 h-8 pl-1 pr-2 rounded-full border border-line bg-surface text-sm text-fg-secondary transition-colors hover:border-line-strong hover:text-fg"
      >
        {pending ? (
          <span className="inline-block h-6 w-6 rounded-full bg-subtle ring-1 ring-line-strong" />
        ) : (
          <Avatar name={name} src={image} size={24} />
        )}
        <span className="hidden lg:inline max-w-36 truncate">
          {pending ? <span className="tsu-user-name" /> : name}
        </span>
        {!pending && <TsuBadge badge={badge} className="hidden sm:inline-flex" />}
        <span className="sr-only lg:hidden">Tài khoản {pending ? '' : name}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div
          id="tsu-user-menu"
          className="absolute right-0 mt-2 w-64 rounded-lg border border-line-strong bg-surface p-1.5 shadow-lg z-50"
        >
          <div className="flex items-center gap-2.5 px-3 py-2">
            <Avatar name={name} src={image} size={32} />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium text-fg">
                <span className="truncate">{name}</span>
                <TsuBadge badge={badge} />
              </p>
              {name && (
                <p className="text-xs text-fg-muted truncate">
                  @{name}
                  {roleLabel ? ` · ${roleLabel}` : ''}
                </p>
              )}
            </div>
          </div>
          {(canAuthor || canConsole) && <div className={sep} />}
          {canAuthor && (
            <a href={`${CONSOLE_URL}/studio`} className={item}>
              <MenuIcon d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4zM13.5 6.5l4 4" />
              Studio
            </a>
          )}
          {canConsole && (
            <a href={`${CONSOLE_URL}/`} className={item}>
              <MenuIcon d="M4 5h16v10H4zM8 19h8M12 15v4" />
              Quản trị
            </a>
          )}
          <div className={sep} />
          <a href={`${ID_URL}/settings/profile`} className={item}>
            <MenuIcon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" />
            Hồ sơ tài khoản
          </a>
          <a href={`${ID_URL}/settings/security`} className={item}>
            <MenuIcon d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6zM9 12l2 2 4-4" />
            Bảo mật
          </a>
          <a href={to('/settings/appearance')} className={item}>
            <MenuIcon d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5C21 6.4 17 3 12 3Z" />
            Giao diện
          </a>
          <a href={to('/settings/badge')} className={item}>
            <MenuIcon d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />
            Huy hiệu &amp; Pro
          </a>
          <div className={sep} />
          <button type="button" onClick={onLogout} className={item}>
            <MenuIcon d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3" />
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
};

const SearchIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7" />
    <path d="M20 20l-3.2-3.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

const ECO_ORDER: EcoCategory[] = ['system', 'files', 'network', 'utility'];

/**
 * Hệ sinh thái trong menu di động: accordion `<details>` (TDD v2 mục 6.6) - mở/đóng bằng phần tử gốc của trình duyệt,
 * chạy cả khi JavaScript chưa tải, không thêm state. Liên kết về website riêng của app (cùng dữ liệu `EcosystemMenu`).
 */
const MobileEcosystem = ({ to }: { to: (path: string) => string }) => (
  <details className="group">
    <summary className="flex cursor-pointer list-none items-center justify-between px-2 py-2.5 rounded-md text-sm text-fg-secondary hover:bg-subtle">
      Hệ sinh thái
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="transition-transform group-open:rotate-180"
      >
        <path
          d="M6 9l6 6 6-6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </summary>
    <div className="pb-2 pl-3">
      {ECO_ORDER.map((c) => {
        const apps = ECOSYSTEM_APPS.filter((a) => a.category === c);
        if (apps.length === 0) return null;
        return (
          <div key={c} className="mt-2">
            <p className="px-2 pb-1 text-xs font-medium text-fg-muted">{ECO_CATEGORY_LABEL[c]}</p>
            {apps.map((a) => (
              <a
                key={a.id}
                href={a.website || to('/apps')}
                className="block px-2 py-2 rounded-md text-sm text-fg-secondary hover:bg-subtle"
              >
                {a.name}
              </a>
            ))}
          </div>
        );
      })}
      {ECO_GAMES.length > 0 && (
        <div className="mt-2">
          <p className="px-2 pb-1 text-xs font-medium text-fg-muted">Trò chơi</p>
          {ECO_GAMES.map((g) => (
            <a
              key={g.id}
              href={g.website}
              className="block px-2 py-2 rounded-md text-sm text-fg-secondary hover:bg-subtle"
            >
              {g.name}
            </a>
          ))}
        </div>
      )}
      <a
        href={to('/apps')}
        className="mt-2 block px-2 py-2 rounded-md text-sm font-medium text-fg hover:bg-subtle"
      >
        Xem mọi ứng dụng →
      </a>
    </div>
  </details>
);

const MenuIcon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d={d}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
