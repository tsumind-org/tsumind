import React, { useEffect, useRef, useState } from 'react';
import { Avatar, CONSOLE_URL, ID_URL, Icon, MAIN_URL } from '@tsumind/ui';
import { ROLE_LABEL, isRole } from '@tsumind/types';

import type { Viewer } from '../lib/server';

/**
 * Nút avatar ở thanh trên (CON1-a): mở menu tên + `@username` + vai trò, Hồ sơ (cổng `id.`), Về tsumind.com, Đăng
 * xuất. Console không chạy NextAuth ⇒ Đăng xuất đi qua trang đăng xuất của `id.` (phiên dùng chung cookie miền),
 * quay về console sau đó (`id./signout` - nút bấm, không đăng xuất bằng GET). Vai trò ở đây chỉ để hiển thị; cổng quyền thật đọc DB ở backend.
 */
export function AccountMenu({ viewer }: { viewer: NonNullable<Viewer> }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const role = isRole(viewer.role) ? ROLE_LABEL[viewer.role] : viewer.role;
  const signout = `${ID_URL}/signout?callbackUrl=${encodeURIComponent(`${CONSOLE_URL}/`)}`;
  const item =
    'flex items-center gap-2 rounded px-2 py-1.5 text-sm text-fg-secondary hover:bg-hovered hover:text-fg';

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="tsu-account-menu"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <Avatar name={viewer.username} size={32} />
        <span className="sr-only">Tài khoản {viewer.username}</span>
      </button>
      <div
        id="tsu-account-menu"
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-2 w-64 rounded-lg border border-line bg-surface p-1 shadow-lg"
      >
        <div className="flex items-center gap-3 border-b border-line px-2 pb-3 pt-2">
          <Avatar name={viewer.username} size={40} />
          <div className="min-w-0">
            <p className="truncate font-medium text-fg">{viewer.username}</p>
            <p className="truncate font-mono text-xs text-fg-muted">@{viewer.username}</p>
            <p className="mt-1 text-xs text-fg-secondary">{role}</p>
          </div>
        </div>
        <ul className="py-1">
          <li>
            <a href={`${ID_URL}/settings/profile`} className={item}>
              <Icon name="user" size={16} /> Hồ sơ
            </a>
          </li>
          <li>
            <a href={MAIN_URL} className={item}>
              <Icon name="home" size={16} /> Về tsumind.com
            </a>
          </li>
          <li>
            <a href={signout} className={item}>
              <Icon name="arrow-right" size={16} /> Đăng xuất
            </a>
          </li>
        </ul>
      </div>
    </div>
  );
}
