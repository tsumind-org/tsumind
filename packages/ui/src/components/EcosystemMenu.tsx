import React, { useEffect, useRef } from 'react';
import {
  ECOSYSTEM_APPS,
  ECO_GAMES,
  GAMES_HUB_URL,
  ECO_CATEGORY_LABEL,
  appPath,
  type EcoApp,
  type EcoCategory,
  type EcoGame,
} from '../lib/ecosystem';
import { withBase } from '../lib/navBase';
import { useDisclosure } from '../lib/useDisclosure';
import { EcoMark } from './EcoMark';

/**
 * Mega-menu "Sản phẩm" của header (TDD v2 mục 6.2, UI-02, MD-02 - UX3-a 5.2a).
 *
 * - Dữ liệu TĨNH từ `ECOSYSTEM_APPS` + `ECO_GAMES` (không gọi API); nhãn là TÊN SẢN PHẨM (`name`), không tên repo.
 * - Disclosure (`useDisclosure`): Esc trả focus về nút, bấm ngoài/focus rời thì đóng. Từ 15/12/2026 (chủ dự án) CHUỘT
 *   đưa vào chữ "Sản phẩm" là mở, rời khỏi chữ VÀ bảng là đóng (trễ `HOVER_CLOSE_MS` để đi qua khe giữa nút và
 *   bảng). Chỉ với `pointerType === 'mouse'`: cảm ứng/bút vẫn bấm-để-mở (hover giả trên cảm ứng mở rồi đóng ngay).
 *   Bàn phím vẫn Enter/Space.
 * - Tên nhóm là `<p>` gắn `aria-labelledby` cho danh sách, KHÔNG `h2`: header đứng trước `h1` của trang, tiêu đề ở
 *   đây làm sai thứ tự tiêu đề (axe `heading-order`).
 * - Khối nội dung chỉ vẽ khi MỞ ⇒ logo không tải ở lần vẽ đầu (không cộng vào LCP/`budget:js` của trang).
 * - Biểu tượng: `EcoMark` (dùng chung với menu di động - logo thật ở mọi origin).
 */

/** Trễ đóng khi chuột rời - đủ để kéo chuột từ chữ xuống bảng qua khe ~12px mà không chớp đóng. */
const HOVER_CLOSE_MS = 160;

const CATEGORY_ORDER: EcoCategory[] = ['system', 'files', 'network', 'utility'];

type Props = {
  /** Gốc URL site chính (`useNavBase`); trống = tương đối. */
  base: string;
  /** Đang ở danh mục ứng dụng: tô đậm nút như mục đang mở. */
  active?: boolean;
};

export const EcosystemMenu = ({ base, active = false }: Props) => {
  const to = (path: string) => withBase(base, path);
  const { open, setOpen, toggle, box, btn, onBlur } = useDisclosure();
  const close = () => setOpen(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Đang mở VÌ chuột đang ở trên: bấm chữ lúc đó giữ mở (không đảo thành đóng ngay dưới tay người dùng).
  const hovering = useRef(false);
  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stopTimer, []);
  const onPointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    stopTimer();
    hovering.current = true;
    setOpen(true);
  };
  const onPointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    hovering.current = false;
    stopTimer();
    timer.current = setTimeout(close, HOVER_CLOSE_MS);
  };
  const onClick = (e: React.MouseEvent) => {
    // Bấm CHUỘT lúc đang hover ⇒ luôn mở. Enter/Space (`detail === 0`) luôn đảo trạng thái.
    // Không xét `open`: bấm nhanh thì hover chưa kịp vẽ lại, `open` còn là false và `toggle` sẽ đóng ngay menu vừa mở.
    if (e.detail > 0 && hovering.current) return setOpen(true);
    toggle();
  };

  const groups = CATEGORY_ORDER.map((c) => ({
    key: c,
    label: ECO_CATEGORY_LABEL[c],
    apps: ECOSYSTEM_APPS.filter((a) => a.category === c),
  })).filter((g) => g.apps.length > 0);

  return (
    <div ref={box} onBlur={onBlur} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls="tsu-eco-menu"
        onClick={onClick}
        className={`inline-flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors duration-fast ${
          open || active ? 'text-fg' : 'text-fg-secondary hover:text-fg'
        }`}
      >
        Sản phẩm
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={`transition-transform duration-fast ${open ? 'rotate-180' : ''}`}
        >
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
        // Neo vào <header> (sticky = khối chứa của phần tử absolute) ⇒ trải hết bề ngang header.
        <div
          id="tsu-eco-menu"
          className="absolute inset-x-0 top-full border-b border-line-strong bg-surface shadow-lg z-50"
        >
          <div className="max-w-6xl mx-auto px-4 py-6 grid gap-6 lg:grid-cols-[1fr_15rem]">
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {groups.map((g) => (
                <div key={g.key}>
                  <p
                    id={`tsu-eco-${g.key}`}
                    className="px-2 mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted"
                  >
                    {g.label}
                  </p>
                  <ul className="space-y-0.5" aria-labelledby={`tsu-eco-${g.key}`}>
                    {g.apps.map((a) => (
                      <li key={a.id}>
                        <EcoLink href={a.website || to(appPath(a))} item={a} onClick={close} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="grid gap-6 content-start">
              <div>
                <p
                  id="tsu-eco-games"
                  className="px-2 mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted"
                >
                  Trò chơi
                </p>
                <ul className="space-y-0.5" aria-labelledby="tsu-eco-games">
                  {ECO_GAMES.map((g) => (
                    <li key={g.id}>
                      <EcoLink href={g.website} item={g} onClick={close} compact />
                    </li>
                  ))}
                </ul>
                <a
                  href={GAMES_HUB_URL}
                  onClick={close}
                  className="mt-1 block px-2 py-1.5 rounded-md text-sm text-fg-secondary hover:bg-hovered hover:text-fg"
                >
                  Mọi trò chơi →
                </a>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4 lg:col-span-2">
              <a
                href={to('/apps')}
                onClick={close}
                className="inline-flex min-h-11 items-center px-2 rounded-md text-sm font-semibold text-link hover:bg-hovered"
              >
                Xem tất cả ứng dụng →
              </a>
              <a
                href={to('/install')}
                onClick={close}
                className="inline-flex min-h-11 items-center px-2 rounded-md text-sm text-fg-secondary hover:bg-hovered hover:text-fg"
              >
                Cài bằng một lệnh
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

type EcoLinkProps = {
  href: string;
  item: EcoApp | EcoGame;
  onClick: () => void;
  /** Bỏ dòng mô tả (cột Trò chơi hẹp). */
  compact?: boolean;
};

const EcoLink = ({ href, item, onClick, compact }: EcoLinkProps) => (
  <a
    href={href}
    onClick={onClick}
    className="flex items-start gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-hovered"
  >
    <EcoMark item={item} />
    <span className="min-w-0">
      <span className="block text-sm font-medium text-fg truncate">{item.name}</span>
      {!compact && <span className="block text-xs text-fg-muted truncate">{item.tagline}</span>}
    </span>
  </a>
);
