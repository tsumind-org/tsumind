import React from 'react';
import { Logo } from '@tsumind/ui';
import { HO_SO_TAC_GIA as H } from '../lib/hoSoTacGia';

/**
 * Hồ sơ tác giả ở cuối trang chủ (ECO-c) - thay khối "Tải về rồi mà Windows cảnh báo?" (hướng dẫn đó nay ở
 * `/install#windows-canh-bao`). Nội dung chỉ từ `lib/hoSoTacGia.ts` (chép từ `docs/ho-so-tac-gia.md`).
 *
 * Ảnh do chủ dự án giao 23/12/2026, đã tách nền (WebP trong suốt, đúng cả hai chế độ), phục vụ từ chính tên miền
 * (`public/tac-gia/`, nguồn ở `packages/brand/source/tac-gia/`). `srcSet` cho màn hình mật độ cao; `loading="lazy"`
 * vì khối ở cuối trang, không tính vào LCP.
 */
export function AuthorAvatar({ size = 128 }: { size?: number }) {
  return (
    <img
      src="/tac-gia/avatar-256.webp"
      srcSet="/tac-gia/avatar-256.webp 256w, /tac-gia/avatar-512.webp 512w, /tac-gia/avatar-1024.webp 1024w"
      sizes={`${size}px`}
      width={size}
      height={size}
      alt={`Ảnh đại diện ${H.name}`}
      loading="lazy"
      decoding="async"
      className="tsu-author-avatar shrink-0 rounded-full"
    />
  );
}

export default function AuthorProfile() {
  return (
    <section aria-labelledby="tac-gia" className="pt-16 pb-8">
      <div className="reveal relative overflow-hidden rounded-lg border border-line bg-surface">
        <div className="tsu-cta-pattern" aria-hidden="true" />
        <div className="relative grid gap-8 p-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:p-12 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_minmax(0,15rem)]">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <AuthorAvatar />
            <p className="mt-5 text-xs font-medium uppercase tracking-[var(--ls-caps-label)] text-fg-muted">
              Tác giả
            </p>
            <h2 id="tac-gia" className="mt-1 text-xl font-semibold text-fg text-balance">
              {H.name}
            </h2>
            {/* Cùng ảnh chữ TSUMIND với dòng "Tác giả" trên thẻ sản phẩm (EcoAppCard `AuthorLine`). */}
            <p className="mt-2 inline-flex">
              <Logo variant="wordmark" size={16} />
            </p>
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

          <img
            src="/tac-gia/linh-vat-480.webp"
            srcSet="/tac-gia/linh-vat-480.webp 370w, /tac-gia/linh-vat-983.webp 757w"
            sizes="(min-width: 1024px) 240px, 208px"
            width={757}
            height={983}
            alt="Linh vật cú máy của TsuMIND"
            loading="lazy"
            decoding="async"
            className="mx-auto h-auto w-52 max-w-full self-end md:col-span-2 lg:col-span-1 lg:w-60"
          />
        </div>
      </div>
    </section>
  );
}
