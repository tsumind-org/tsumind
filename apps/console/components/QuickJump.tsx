import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Icon, foldVi, useCombobox } from '@tsumind/ui';
import type { IconName } from '@tsumind/ui';

/**
 * Ô tìm nhanh của thanh trên (CON1-a): gõ tên khu ⇒ nhảy tới. Ctrl/⌘+K đưa con trỏ vào ô từ bất kỳ đâu. Combobox
 * ARIA dùng chung (`useCombobox`) - cùng cách bảng lệnh của tsumind.com; so khớp không dấu (`foldVi`).
 */
export type JumpItem = { href: string; label: string; desc: string; icon: IconName };

export function QuickJump({ items }: { items: JumpItem[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);

  const hits = useMemo(() => {
    const k = foldVi(q.trim());
    if (!k) return items;
    // Khớp TÊN khu đứng trước khớp mô tả ("nhật ký" ⇒ Nhật ký bảo mật trước An ninh phát hành).
    const byLabel = items.filter((i) => foldVi(i.label).includes(k));
    const byDesc = items.filter((i) => !byLabel.includes(i) && foldVi(i.desc).includes(k));
    return [...byLabel, ...byDesc];
  }, [q, items]);

  const close = () => {
    setOpen(false);
    setQ('');
  };
  const pick = (i: number, newTab: boolean) => {
    const it = hits[i];
    if (!it) return;
    if (newTab) window.open(it.href, '_blank', 'noopener');
    else void router.push(it.href);
    close();
    input.current?.blur();
  };
  const shown = open ? hits.length : 0;
  const cb = useCombobox({
    count: shown,
    listId: 'tsu-jump',
    onPick: pick,
    autoFirst: true,
    resetKey: hits,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="relative hidden w-full max-w-xs sm:block">
      <label htmlFor="tsu-jump-input" className="sr-only">
        Tìm nhanh khu điều hành
      </label>
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-muted">
        <Icon name="search" size={16} />
      </span>
      <input
        ref={input}
        id="tsu-jump-input"
        type="text"
        autoComplete="off"
        spellCheck={false}
        placeholder="Tìm khu…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        {...cb.inputProps}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            close();
            input.current?.blur();
            return;
          }
          cb.inputProps.onKeyDown(e);
        }}
        className="h-9 w-full rounded-md border border-line-control bg-surface pl-8 pr-14 text-sm text-fg placeholder:text-fg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      />
      <kbd
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-line px-1.5 font-mono text-[11px] text-fg-muted"
      >
        Ctrl K
      </kbd>
      <ul
        id="tsu-jump"
        role="listbox"
        aria-label="Khu điều hành"
        hidden={shown === 0}
        // Bấm chuột chọn mục trước khi ô mất focus (onBlur đóng danh sách).
        onMouseDown={(e) => e.preventDefault()}
        className="absolute left-0 right-0 top-full z-50 mt-1 max-h-80 overflow-auto rounded-md border border-line bg-surface p-1 shadow-lg"
      >
        {open &&
          hits.map((it, i) => {
            const p = cb.optionProps(i);
            return (
              <li
                key={it.href}
                {...p}
                className={`flex cursor-pointer items-start gap-2 rounded px-2 py-1.5 text-sm ${
                  p['aria-selected'] ? 'bg-hovered text-fg' : 'text-fg-secondary'
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  <Icon name={it.icon} size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block font-medium text-fg">{it.label}</span>
                  <span className="block truncate text-xs text-fg-muted">{it.desc}</span>
                </span>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
