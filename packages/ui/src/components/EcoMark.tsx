import React from 'react';
import type { EcoApp, EcoGame } from '../lib/ecosystem';

/**
 * Biểu tượng một sản phẩm/trò chơi trong menu "Hệ sinh thái" - DÙNG CHUNG cho mega-menu PC (`EcosystemMenu`) và
 * accordion di động (`MobileEcosystem` trong `SiteHeader`) (Phase UX3-ic). Đừng chép lại phần vẽ này ở menu thứ ba.
 *
 * - `EcoIcon` nằm ở frontend-main nên không dùng được ở đây ⇒ vẽ `<img>` logo thật. Đường ảnh LUÔN tương đối
 *   (`/eco/...`): mỗi app tự phục vụ bản sao của mình (`copy-shared-assets.js` chép `eco/` sang `id.`/`console.` lúc
 *   dựng) nên hợp CSP `img-src 'self'`. Trước 15/12/2026 `id.`/`console.` vẽ ô glyph thay logo dù ảnh đã có sẵn.
 * - Ô glyph (`tint` + `icon`) CHỈ dành cho sản phẩm chưa có logo.
 * - Logo hai bản (`logoLight`): `.tsu-eco-dark`/`.tsu-eco-light` ẩn theo chế độ (`globals.css` của frontend-main).
 * - `alt=""`: tên sản phẩm đã có chữ ngay cạnh. `loading="lazy"` + `decoding="async"` để menu mở không giật.
 */
export const EcoMark = ({ item, size = 28 }: { item: EcoApp | EcoGame; size?: number }) => {
  const light = 'logoLight' in item ? item.logoLight : undefined;
  if (item.logo) {
    const pairs: Array<[string, string]> = light
      ? [
          [item.logo, 'tsu-eco-dark'],
          [light, 'tsu-eco-light'],
        ]
      : [[item.logo, '']];
    return (
      <span className="inline-flex shrink-0" style={{ width: size, height: size }}>
        {pairs.map(([src, cls]) => (
          <img
            key={src}
            src={src}
            alt=""
            width={size}
            height={size}
            loading="lazy"
            decoding="async"
            className={`${cls} shrink-0 object-contain`}
            style={{ width: size, height: size }}
          />
        ))}
      </span>
    );
  }
  const glyph = Math.round(size * 0.57);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-md text-white"
      style={{ width: size, height: size, backgroundColor: item.tint[0] }}
      aria-hidden="true"
    >
      <svg
        width={glyph}
        height={glyph}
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
