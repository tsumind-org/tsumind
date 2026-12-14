import React, { useState } from 'react';
import { Drawer, Icon, TableOfContents } from '@tsumind/ui';
import type { TocItem } from '@tsumind/ui';
import type { DocBranch } from '../lib/docTree';

type DocsLayoutProps = {
  tree: DocBranch[];
  currentSlug: string;
  toc: TocItem[];
  children: React.ReactNode;
};

/**
 * Khung 3 cột của `/docs/[slug]` (PG-10, TDD v2 mục 6 + 7.6): cây chuyên mục · thân bài `--measure` · mục lục.
 *
 * - >= 1280 px (xl): đủ ba cột, cây và mục lục dính khi cuộn.
 * - 1024-1279 px (lg): cây · thân bài; mục lục lên ĐẦU cột thân bài (mục lục dưới bài dài thì không ai thấy).
 * - < 1024 px: cây gập vào `Drawer` mở bằng nút "Tất cả tài liệu" - danh sách dài trước thân bài đẩy nội dung
 *   xuống dưới nếp gấp trên điện thoại.
 *
 * Cây chỉ hiện khi có hơn MỘT tài liệu: khai cột cho một mục duy nhất là phí 14rem bề ngang.
 */
export default function DocsLayout({ tree, currentSlug, toc, children }: DocsLayoutProps) {
  const [open, setOpen] = useState(false);
  const total = tree.reduce((n, b) => n + b.items.length, 0);
  const hasTree = total > 1;
  const nav = (where: 'side' | 'drawer') => (
    <nav aria-label="Cây tài liệu" className="space-y-5">
      {tree.map((b) => (
        <div key={b.key}>
          <p className="mb-1.5 text-xs font-semibold text-fg-muted">{b.label}</p>
          <ul className="space-y-0.5 border-l border-line">
            {b.items.map((d) => {
              const here = d.slug === currentSlug;
              return (
                <li key={d.slug}>
                  <a
                    href={`/docs/${d.slug}`}
                    aria-current={here ? 'page' : undefined}
                    onClick={where === 'drawer' ? () => setOpen(false) : undefined}
                    className={`-ml-px block border-l-2 py-1.5 pl-3 text-sm transition-colors ${
                      here
                        ? 'border-primary font-medium text-link'
                        : 'border-transparent text-fg-secondary hover:border-line-strong hover:text-fg'
                    }`}
                  >
                    {d.title}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
  const tocBox = toc.length > 0 ? <TableOfContents items={toc} /> : null;
  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {hasTree && (
        <div className="mb-6 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="docs-tree"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-3.5 text-sm text-fg-secondary transition-colors hover:border-line-strong hover:text-fg"
          >
            <Icon name="menu" size={16} />
            Tất cả tài liệu
            <span className="text-xs text-fg-muted">{total}</span>
          </button>
          <Drawer open={open} onClose={() => setOpen(false)} id="docs-tree" title="Tài liệu">
            {nav('drawer')}
          </Drawer>
        </div>
      )}
      <div
        className={`grid gap-8 lg:items-start ${
          hasTree
            ? 'lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_15rem]'
            : 'xl:grid-cols-[minmax(0,1fr)_15rem]'
        }`}
      >
        {hasTree && (
          <aside className="hidden min-w-0 lg:block lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
            {nav('side')}
          </aside>
        )}
        <div className="measure mx-auto w-full min-w-0">
          {tocBox && <div className="mb-8 xl:hidden">{tocBox}</div>}
          {children}
        </div>
        {tocBox && <aside className="hidden min-w-0 xl:block xl:sticky xl:top-20">{tocBox}</aside>}
      </div>
    </div>
  );
}
