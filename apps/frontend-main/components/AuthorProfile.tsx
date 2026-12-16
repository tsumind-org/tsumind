import React from 'react';
import { HO_SO_TAC_GIA as H } from '../lib/hoSoTacGia';

/**
 * Hồ sơ tác giả ở cuối trang chủ (ECO-c) - thay khối "Tải về rồi mà Windows cảnh báo?" (hướng dẫn đó nay ở
 * `/docs/windows-smartscreen`). Nội dung chỉ từ `lib/hoSoTacGia.ts` (chép từ `docs/ho-so-tac-gia.md`).
 *
 * Avatar là SVG TỰ VẼ (chủ dự án chốt 10/12/2026: hình người, kính mờ + bóng + gradient bằng token): không ảnh
 * ngoài (CSP `img-src`, không thêm yêu cầu mạng vào LCP), màu ăn theo `--primary`/`--bg-surface` nên đúng ở cả
 * hai chế độ. Trang chủ chỉ có MỘT hồ sơ nên id gradient cố định là đủ.
 */
export function AuthorAvatar({ size = 96 }: { size?: number }) {
  return (
    <span
      className="tsu-author-avatar tsu-glass relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 96 96"
        width={size}
        height={size}
        role="img"
        aria-label={`Ảnh đại diện ${H.name}`}
      >
        <defs>
          <linearGradient id="tsu-ava-nen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--primary)', stopOpacity: 0.28 }} />
            <stop offset="1" style={{ stopColor: 'var(--primary)', stopOpacity: 0.04 }} />
          </linearGradient>
          <linearGradient id="tsu-ava-nguoi" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--primary)', stopOpacity: 0.95 }} />
            <stop offset="1" style={{ stopColor: 'var(--primary)', stopOpacity: 0.45 }} />
          </linearGradient>
        </defs>
        <rect width="96" height="96" fill="url(#tsu-ava-nen)" />
        <circle cx="48" cy="38" r="16" fill="url(#tsu-ava-nguoi)" />
        <path d="M16 96c0-19 14.3-32 32-32s32 13 32 32z" fill="url(#tsu-ava-nguoi)" />
        <ellipse
          cx="42"
          cy="31"
          rx="6"
          ry="4"
          style={{ fill: 'var(--bg-surface)', opacity: 0.35 }}
        />
      </svg>
    </span>
  );
}

export default function AuthorProfile() {
  return (
    <section aria-labelledby="tac-gia" className="pt-16 pb-8">
      <div className="reveal relative overflow-hidden rounded-lg border border-line bg-surface">
        <div className="tsu-cta-pattern" aria-hidden="true" />
        <div className="relative grid gap-8 p-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:p-12">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <AuthorAvatar />
            <p className="mt-5 text-xs font-medium uppercase tracking-[var(--ls-caps-label)] text-fg-muted">
              Tác giả
            </p>
            <h2 id="tac-gia" className="mt-1 text-xl font-semibold text-fg text-balance">
              {H.name}
            </h2>
            <p className="mt-1 text-sm text-fg-secondary">{H.brand}</p>
            <p className="mt-1 text-sm text-fg-muted">{H.location}</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm md:justify-start">
              {H.links.map((l) => (
                <li key={l.href}>
                  <a
                    className="text-link underline"
                    href={l.href}
                    {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {l.label}
                    {l.external ? <span className="sr-only"> (mở tab mới)</span> : null}
                  </a>
                </li>
              ))}
              <li>
                <a className="text-link underline" href="/gioi-thieu">
                  Giới thiệu
                </a>
              </li>
            </ul>
          </div>

          <div className="min-w-0">
            <p className="font-medium text-fg text-balance">{H.title}</p>
            {H.intro.map((p) => (
              <p key={p} className="mt-3 text-fg-secondary">
                {p}
              </p>
            ))}
            <ul className="mt-5 space-y-2 text-sm text-fg-secondary">
              {H.strengths.map((s) => (
                <li key={s} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                  />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {H.tech.map((t) => (
                <div key={t.group} className="min-w-0">
                  <dt className="text-xs text-fg-muted">{t.group}</dt>
                  <dd className="mt-0.5 text-fg">{t.items.join(' · ')}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
