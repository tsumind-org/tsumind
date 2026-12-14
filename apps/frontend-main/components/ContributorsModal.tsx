import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal } from '@tsumind/ui';

import { useLoader } from '../lib/useLoader';
import {
  ecoContributorAvatarUrl,
  ecoContributorsListUrl,
  parseContributorList,
  type EcoContributor,
} from '../lib/contributors';

/**
 * Modal "Người đóng góp" của một app (Phase ECO-h): mở khi bấm nhãn "Cộng đồng: N người đóng góp" trên thẻ.
 *
 * Dữ liệu là tệp tĩnh `/nguoi-dong-gop/<owner>--<tên>.json` do `scripts/eco-contributors.js` chụp hằng tuần, nạp LƯỜI
 * lúc mở (không vào bundle của `/` và `/apps`). Avatar là WebP 48 px TỰ HOST theo ID số GitHub: trình duyệt người xem
 * không gọi GitHub (riêng tư + CSP `img-src`). Chỉ trang đang xem vẽ ảnh, ảnh `loading="lazy"` - repo lớn
 * (lotus-share ~250 người) không tải cả trăm ảnh một lúc.
 *
 * Vẽ qua portal ra `document.body` và chặn nổi bọt: thẻ app ở `/apps` bắt cú bấm vào vùng trống để chọn/bỏ chọn, sự kiện
 * React đi xuyên portal, nên thiếu `stopPropagation` thì bấm trong modal sẽ đổi lựa chọn của thẻ phía sau.
 */
export const PAGE_SIZE = 24;
type Props = { appName: string; repo: string; total: number; onClose: () => void };

export default function ContributorsModal({ appName, repo, total, onClose }: Props) {
  const [people, setPeople] = useState<EcoContributor[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(0);
  const prevRef = useRef<HTMLButtonElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  // Nút vừa bấm bị `disabled` ở trang đầu/cuối thì focus rơi về <body> - chuyển sang nút còn lại SAU khi vẽ lại
  // (lúc bấm, nút kia có thể vẫn đang disabled nên không nhận focus được).
  const moveFocus = useRef<'prev' | 'next' | null>(null);
  useEffect(() => {
    if (moveFocus.current === 'prev') prevRef.current?.focus();
    if (moveFocus.current === 'next') nextRef.current?.focus();
    moveFocus.current = null;
  }, [page]);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(ecoContributorsListUrl(repo), { signal });
        if (signal?.aborted) return;
        const list = res.ok ? parseContributorList(await res.json()) : null;
        if (signal?.aborted) return;
        if (list) setPeople(list);
        else setFailed(true);
      } catch {
        if (!signal?.aborted) setFailed(true);
      }
    },
    [repo]
  );
  useLoader(load);

  const pages = people ? Math.max(1, Math.ceil(people.length / PAGE_SIZE)) : 1;
  const shown = people ? people.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : [];

  if (typeof document === 'undefined') return null;
  return createPortal(
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- chỉ chặn nổi bọt tới thẻ app, không phải vùng bấm
    <div data-no-card-toggle="" onClick={(e) => e.stopPropagation()}>
      <Modal open onClose={onClose} title={`Người đóng góp - ${appName}`}>
        <p className="text-sm text-fg-secondary">
          Ngoài TsuMIND, {total} người đã đóng góp mã nguồn cho {appName} (tính cả dự án gốc nếu là
          bản phát triển tiếp). Số liệu chụp từ GitHub hằng tuần.
        </p>
        {failed && (
          <p className="mt-4 text-sm text-danger-ink" role="alert">
            Chưa tải được danh sách. Thử lại sau.
          </p>
        )}
        {!people && !failed && (
          <p className="mt-4 text-sm text-fg-muted" role="status">
            Đang tải…
          </p>
        )}
        {people && (
          <>
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2" data-contributors-list="">
              {shown.map((p) => (
                <li key={p.id}>
                  <a
                    href={`https://github.com/${p.login}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-3 rounded-md border border-line px-3 py-2 transition-colors hover:border-line-strong hover:bg-hovered"
                  >
                    {/* Ảnh trang trí - tên đứng ngay cạnh. eslint: <img> thường vì ảnh tĩnh tự host cỡ cố định. */}
                    <img
                      src={ecoContributorAvatarUrl(p.id)}
                      alt=""
                      width={32}
                      height={32}
                      loading="lazy"
                      decoding="async"
                      className="h-8 w-8 shrink-0 rounded-full bg-hovered"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-fg">{p.login}</span>
                      <span className="block text-xs text-fg-muted">
                        {p.contributions.toLocaleString('vi-VN')} đóng góp
                      </span>
                    </span>
                    <span className="sr-only"> - hồ sơ GitHub (mở tab mới)</span>
                  </a>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <nav
                className="mt-4 flex items-center justify-between gap-2 text-sm"
                aria-label="Phân trang người đóng góp"
              >
                <button
                  ref={prevRef}
                  type="button"
                  className="rounded-md border border-line px-3 py-1.5 text-fg transition-colors hover:bg-hovered disabled:opacity-50"
                  onClick={() => {
                    if (page - 1 <= 0) moveFocus.current = 'next';
                    setPage((n) => Math.max(0, n - 1));
                  }}
                  disabled={page === 0}
                >
                  Trang trước
                </button>
                <span className="text-fg-muted" aria-live="polite">
                  Trang {page + 1}/{pages}
                </span>
                <button
                  ref={nextRef}
                  type="button"
                  className="rounded-md border border-line px-3 py-1.5 text-fg transition-colors hover:bg-hovered disabled:opacity-50"
                  onClick={() => {
                    if (page + 1 >= pages - 1) moveFocus.current = 'prev';
                    setPage((n) => Math.min(pages - 1, n + 1));
                  }}
                  disabled={page >= pages - 1}
                >
                  Trang sau
                </button>
              </nav>
            )}
          </>
        )}
      </Modal>
    </div>,
    document.body
  );
}
