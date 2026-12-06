import React from 'react';
import {
  ECOSYSTEM_APPS,
  ECO_GAMES,
  ECO_CATEGORY_LABEL,
  type EcoApp,
  type EcoCategory,
  type EcoGame,
} from '../lib/ecosystem';
import { withBase } from '../lib/navBase';
import { useDisclosure } from '../lib/useDisclosure';

/**
 * Mega-menu "Hệ sinh thái" của header (TDD v2 mục 6.2, UI-02, MD-02 - UX3-a 5.2a).
 *
 * - Dữ liệu TĨNH từ `ECOSYSTEM_APPS` + `ECO_GAMES` (không gọi API); nhãn là TÊN SẢN PHẨM (`name`), không tên repo.
 * - Disclosure bấm-để-mở (`useDisclosure`): Esc trả focus về nút, bấm ngoài/focus rời thì đóng.
 * - Tên nhóm là `<p>` gắn `aria-labelledby` cho danh sách, KHÔNG `h2`: header đứng trước `h1` của trang, tiêu đề ở
 *   đây làm sai thứ tự tiêu đề (axe `heading-order`).
 * - Khối nội dung chỉ vẽ khi MỞ ⇒ logo không tải ở lần vẽ đầu (không cộng vào LCP/`budget:js` của trang).
 * - Biểu tượng: `EcoIcon` nằm ở frontend-main nên không dùng được ở đây ⇒ vẽ `<img>` logo thật khi header ở CÙNG
 *   origin với site chính (`base` trống). Ở cổng `id.`/`console.` (`base` là URL tuyệt đối) CSP `img-src 'self'` chặn ảnh
 *   của site chính ⇒ vẽ ô glyph (`tint` + `icon`) - không mạng, không nới CSP.
 */

const CATEGORY_ORDER: EcoCategory[] = ['system', 'files', 'network', 'utility'];

type Props = {
  /** Gốc URL site chính (`useNavBase`); trống = tương đối. */
  base: string;
};

export const EcosystemMenu = ({ base }: Props) => {
  const to = (path: string) => withBase(base, path);
  const { open, setOpen, toggle, box, btn, onBlur } = useDisclosure();
  const close = () => setOpen(false);

  const groups = CATEGORY_ORDER.map((c) => ({
    key: c,
    label: ECO_CATEGORY_LABEL[c],
    apps: ECOSYSTEM_APPS.filter((a) => a.category === c),
  })).filter((g) => g.apps.length > 0);

  return (
    <div ref={box} onBlur={onBlur}>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls="tsu-eco-menu"
        onClick={toggle}
        className={`inline-flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors duration-fast ${
          open ? 'text-fg' : 'text-fg-secondary hover:text-fg'
        }`}
      >
        Hệ sinh thái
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
                        <EcoLink
                          href={a.website || to('/apps')}
                          item={a}
                          base={base}
                          onClick={close}
                        />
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
                      <EcoLink href={g.website} item={g} base={base} onClick={close} compact />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-line pt-4 space-y-1">
                <a
                  href={to('/apps#cai-bang-lenh')}
                  onClick={close}
                  className="block px-2 py-1.5 rounded-md text-sm font-medium text-fg hover:bg-hovered"
                >
                  Cài bằng một lệnh →
                </a>
                <a
                  href={to('/apps')}
                  onClick={close}
                  className="block px-2 py-1.5 rounded-md text-sm text-fg-secondary hover:bg-hovered hover:text-fg"
                >
                  Xem tất cả ứng dụng
                </a>
              </div>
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
  base: string;
  onClick: () => void;
  /** Bỏ dòng mô tả (cột Trò chơi hẹp). */
  compact?: boolean;
};

const EcoLink = ({ href, item, base, onClick, compact }: EcoLinkProps) => (
  <a
    href={href}
    onClick={onClick}
    className="flex items-start gap-3 px-2 py-1.5 rounded-md transition-colors hover:bg-hovered"
  >
    <EcoMark item={item} base={base} />
    <span className="min-w-0">
      <span className="block text-sm font-medium text-fg truncate">{item.name}</span>
      {!compact && <span className="block text-xs text-fg-muted truncate">{item.tagline}</span>}
    </span>
  </a>
);

const SIZE = 28;

const EcoMark = ({ item, base }: { item: EcoApp | EcoGame; base: string }) => {
  const light = 'logoLight' in item ? item.logoLight : undefined;
  if (item.logo && !base) {
    const pairs: Array<[string, string]> = light
      ? [
          [item.logo, 'tsu-eco-dark'],
          [light, 'tsu-eco-light'],
        ]
      : [[item.logo, '']];
    return (
      <span className="inline-flex shrink-0" style={{ width: SIZE, height: SIZE }}>
        {pairs.map(([src, cls]) => (
          <img
            key={src}
            src={src}
            alt=""
            width={SIZE}
            height={SIZE}
            loading="lazy"
            decoding="async"
            className={`${cls} shrink-0 object-contain rounded-md`}
            style={{ width: SIZE, height: SIZE }}
          />
        ))}
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-md text-white"
      style={{ width: SIZE, height: SIZE, backgroundColor: item.tint[0] }}
      aria-hidden="true"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={item.icon} />
      </svg>
    </span>
  );
};
