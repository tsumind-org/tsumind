import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ECOSYSTEM_APPS, ECO_CATEGORY_LABEL } from '../lib/ecosystem';
import { foldVi } from '../lib/foldVi';
import { useCombobox } from '../lib/useCombobox';
import { useFocusTrap } from '../lib/useFocusTrap';
import { withBase } from '../lib/navBase';
import { CONSOLE_URL, ID_URL } from '../lib/siteUrls';

/**
 * Bảng lệnh Ctrl/⌘+K (TDD v2 mục 6.3, UI-03, MD-01). Nạp LƯỜI từ `SiteHeader` bằng `React.lazy` - không nằm trong JS
 * tải ban đầu của trang nào (PF-02, `budget:js`). KHÔNG xuất qua `src/index.tsx`: barrel kéo nó vào chunk chung.
 *
 * Ba nhóm:
 *   - Ứng dụng: lọc CỤC BỘ `ECOSYSTEM_APPS` (không cần mạng), bỏ dấu bằng `foldVi`.
 *   - Bài viết & Tài liệu: `GET /api/search?q=&page_size=5`, debounce 200 ms, huỷ bằng `AbortController`. Chỉ gọi
 *     khi cùng origin với site chính (`searchApi`) - ở cổng `id.`/`console.` CSP `connect-src 'self'` và CORS chặn,
 *     nên ở đó chỉ còn mục "Tìm … trên trang tìm kiếm".
 *   - Lệnh nhanh theo vai trò. Lọc vai trò ở đây chỉ dọn giao diện; cổng thật ở máy chủ.
 */

export type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
  /** Gốc URL site chính ('' = cùng origin). */
  base: string;
  signedIn: boolean;
  canAuthor: boolean;
  canConsole: boolean;
  onLogout: () => void;
};

type Group = 'apps' | 'content' | 'commands';
type Item = {
  key: string;
  group: Group;
  label: string;
  hint?: string;
  href?: string;
  run?: () => void;
};
type Hit = { id: string | number; kind: 'post' | 'doc'; slug: string; title: string };

const GROUP_LABEL: Record<Group, string> = {
  apps: 'Ứng dụng',
  content: 'Bài viết & Tài liệu',
  commands: 'Lệnh nhanh',
};
const MIN_QUERY = 2;
const MAX_APPS = 6;
const LIST_ID = 'tsu-cmdk-list';

export const CommandPalette = ({
  open,
  onClose,
  base,
  signedIn,
  canAuthor,
  canConsole,
  onLogout,
}: CommandPaletteProps) => {
  const to = (path: string) => withBase(base, path);
  const searchApi = base === '';
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useFocusTrap(open, panel, onClose, input);

  const [q, setQ] = useState('');
  const query = q.trim();
  const fq = foldVi(query);
  // Kết quả máy chủ gắn với truy vấn sinh ra nó: chỉ hiện khi còn khớp ô nhập (không đặt state đồng bộ trong effect).
  const [found, setFound] = useState<{ q: string; hits: Hit[]; error: boolean } | null>(null);

  useEffect(() => {
    if (!open || !searchApi || query.length < MIN_QUERY) return undefined;
    const ac = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&page_size=5`, {
          signal: ac.signal,
        });
        const body = (await res.json().catch(() => ({}))) as { data?: Hit[] };
        if (ac.signal.aborted) return;
        // `lib/api.ts` từng nuốt lỗi thành `[]` - ở đây lỗi phải NÓI ra, không thành "không có kết quả".
        setFound({ q: query, hits: res.ok ? body.data || [] : [], error: !res.ok });
      } catch {
        if (!ac.signal.aborted) setFound({ q: query, hits: [], error: true });
      }
    }, 200);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [open, searchApi, query]);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    const apps = ECOSYSTEM_APPS.filter(
      (a) => !fq || foldVi(`${a.name} ${a.id} ${a.tagline}`).includes(fq)
    ).slice(0, MAX_APPS);
    for (const a of apps) {
      out.push({
        key: `app-${a.id}`,
        group: 'apps',
        label: a.name,
        hint: ECO_CATEGORY_LABEL[a.category],
        href: a.website || to('/apps'),
      });
    }
    if (query.length >= MIN_QUERY) {
      if (found && found.q === query) {
        for (const h of found.hits) {
          out.push({
            key: `${h.kind}-${h.id}`,
            group: 'content',
            label: h.title,
            hint: h.kind === 'doc' ? 'Tài liệu' : 'Bài viết',
            href: to(h.kind === 'doc' ? `/docs/${h.slug}` : `/blog/${h.slug}`),
          });
        }
      }
      out.push({
        key: 'search-all',
        group: 'content',
        label: `Tìm “${query}” trên trang tìm kiếm`,
        href: to(`/search?q=${encodeURIComponent(query)}`),
      });
    }
    const cmds: Item[] = [];
    if (canAuthor)
      cmds.push({
        key: 'studio',
        group: 'commands',
        label: 'Mở Studio - viết bài',
        href: `${CONSOLE_URL}/studio`,
      });
    if (canConsole)
      cmds.push({ key: 'console', group: 'commands', label: 'Quản trị', href: `${CONSOLE_URL}/` });
    if (signedIn)
      cmds.push({
        key: 'security',
        group: 'commands',
        label: 'Bảo mật tài khoản',
        href: `${ID_URL}/settings/security`,
      });
    cmds.push({
      key: 'appearance',
      group: 'commands',
      label: 'Đổi giao diện',
      href: to('/settings/appearance'),
    });
    cmds.push({ key: 'apps-all', group: 'commands', label: 'Xem mọi ứng dụng', href: to('/apps') });
    if (signedIn)
      cmds.push({ key: 'logout', group: 'commands', label: 'Đăng xuất', run: onLogout });
    else
      cmds.push({ key: 'login', group: 'commands', label: 'Đăng nhập', href: `${ID_URL}/login` });
    for (const c of cmds) if (!fq || foldVi(c.label).includes(fq)) out.push(c);
    return out;
    // `to` chỉ phụ thuộc `base`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fq, query, found, base, signedIn, canAuthor, canConsole, onLogout]);

  const pick = (i: number, newTab: boolean) => {
    const it = items[i];
    if (!it) return;
    if (it.run) {
      onClose();
      it.run();
      return;
    }
    if (!it.href) return;
    if (newTab) {
      window.open(it.href, '_blank', 'noopener');
      return;
    }
    onClose();
    window.location.assign(it.href);
  };

  const { active, inputProps, optionProps } = useCombobox({
    count: items.length,
    listId: LIST_ID,
    onPick: pick,
    autoFirst: true,
  });

  if (!open) return null;

  const loading = searchApi && query.length >= MIN_QUERY && (!found || found.q !== query);
  const failed = !!found && found.q === query && found.error;
  const groups: Group[] = ['apps', 'content', 'commands'];

  // CỔNG ra `document.body` (sửa 15/12/2026): bảng lệnh vẽ trong `<header>`, mà header có `backdrop-filter`
  // (kính mờ) ⇒ header thành KHỐI CHỨA của mọi phần tử `fixed` con. Nền "toàn màn hình" khi đó chỉ phủ đúng
  // dải header (dải tối ở đầu trang), bấm ra vùng trống không trúng nền nên bảng KHÔNG đóng, và `pt-[12vh]`
  // đẩy bảng xuống xa header. Ra khỏi header thì `fixed inset-0` mới thật là cả cửa sổ.
  // Nền TRONG SUỐT (vẫn nhận cú bấm để đóng) - không phủ tối trang; bảng nổi ngay dưới header (h-16 + 8px).
  const node = (
    <div className="fixed inset-0 z-modal flex items-start justify-center sm:px-4 sm:pt-[4.5rem]">
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- nền bắt cú bấm ra ngoài; Esc là đường thoát bằng bàn phím */}
      <div className="absolute inset-0" aria-hidden="true" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Bảng lệnh"
        tabIndex={-1}
        className="relative flex h-full w-full flex-col overflow-hidden bg-surface shadow-lg outline-hidden sm:h-auto sm:max-h-[min(70vh,36rem)] sm:max-w-xl sm:rounded-lg sm:border sm:border-line-strong sm:shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-fg-muted"
          >
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7" />
            <path
              d="M20 20l-3.2-3.2"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
          <input
            ref={input}
            {...inputProps}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Tìm ứng dụng, bài viết, tài liệu hoặc lệnh"
            placeholder="Tìm ứng dụng, bài viết, lệnh…"
            autoComplete="off"
            spellCheck={false}
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-fg outline-hidden placeholder:text-fg-muted"
          />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 shrink-0 items-center rounded-md px-2 text-xs text-fg-muted hover:text-fg"
          >
            <span className="sm:hidden">Đóng</span>
            <kbd className="hidden rounded border border-line px-1.5 py-0.5 font-mono sm:inline">
              Esc
            </kbd>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-2">
          <div id={LIST_ID} role="listbox" aria-label="Kết quả bảng lệnh">
            {groups.map((g) => {
              const rows = items.map((it, i) => ({ it, i })).filter((r) => r.it.group === g);
              if (rows.length === 0) return null;
              return (
                <div
                  key={g}
                  role="group"
                  aria-labelledby={`${LIST_ID}-g-${g}`}
                  className="mb-2 last:mb-0"
                >
                  <div
                    id={`${LIST_ID}-g-${g}`}
                    role="presentation"
                    className="px-3 pb-1 pt-2 text-xs font-medium text-fg-muted"
                  >
                    {GROUP_LABEL[g]}
                  </div>
                  {rows.map(({ it, i }) => (
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- bàn phím đi qua ô combobox (aria-activedescendant)
                    <div
                      key={it.key}
                      {...optionProps(i)}
                      className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm ${
                        i === active ? 'bg-hovered text-fg' : 'text-fg-secondary'
                      }`}
                    >
                      <span className="min-w-0 truncate">{it.label}</span>
                      {it.hint && <span className="shrink-0 text-xs text-fg-muted">{it.hint}</span>}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <p className="px-3 py-2 text-xs text-fg-muted" aria-live="polite">
            {loading
              ? 'Đang tìm bài viết và tài liệu…'
              : failed
                ? 'Không tìm được bài viết lúc này - thử lại sau.'
                : ''}
          </p>
        </div>

        <div className="hidden items-center gap-4 border-t border-line px-4 py-2 text-xs text-fg-muted sm:flex">
          <span>
            <kbd className="font-mono">↑↓</kbd> chọn
          </span>
          <span>
            <kbd className="font-mono">Enter</kbd> mở
          </span>
          <span>
            <kbd className="font-mono">Ctrl Enter</kbd> mở tab mới
          </span>
        </div>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? node : createPortal(node, document.body);
};
