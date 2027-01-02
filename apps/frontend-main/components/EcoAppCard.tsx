import React from 'react';
import { Icon, Badge, ECO_CATEGORY_LABEL, PRODUCT_PRIMARY, appPath } from '@tsumind/ui';
import type { EcoApp } from '@tsumind/ui';
import type { PhienBan as Ban } from '../lib/phienBan';
import EcoIcon from './EcoIcon';
import ExternalArrow from './ExternalArrow';
import PhienBan from './PhienBan';
import PlatformRow, { platformsOf } from './PlatformRow';

/**
 * Thẻ một ứng dụng (trang chủ, /apps). Một bố cục cho mọi thẻ: biểu tượng + tên + danh mục → một câu mô tả →
 * nền tảng và phiên bản → tối đa HAI hành động.
 *
 * Cả thẻ mở trang chi tiết nhờ liên kết ở tên kéo giãn phủ thẻ (`after:absolute after:inset-0`), KHÔNG bọc thẻ trong
 * <a>: nút tải nằm trong <a> là HTML không hợp lệ. Nút nâng `z-10` lên trên lớp phủ.
 * Nút chính: có trang tải thì "Tải về", chỉ chạy trên trình duyệt thì "Mở ứng dụng". Lệnh cài nằm ở trang chi tiết và
 * /install. Trang đích ngoài site mở tab mới, nhãn đọc màn hình nói rõ điều đó.
 * Không có nút/liên kết tới GitHub của hệ (PRODUCT_POLICY 3.10) - dữ liệu danh bạ không mang URL đó.
 *
 * Nền thẻ mang hoạ tiết theo danh mục (`tsu-pt tsu-pt-<category>`): CSS ở globals.css, khối HOẠ TIẾT THEO THỂ LOẠI.
 */
type Props = {
  app: EcoApp;
  ban?: Ban;
  /** Thẻ ở màn đầu: logo tải ngay, không lazy (xem EcoIcon). */
  eager?: boolean;
};

export const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const;
/** Nút trên thẻ cao 44px (vùng chạm), dùng chung với thẻ trò chơi. */
export const NUT_CHINH =
  'group inline-flex h-11 items-center gap-1.5 rounded-md border border-primary-hover bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover';
const NUT_PHU =
  'inline-flex h-11 items-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-fg transition-colors hover:border-line-control hover:bg-hovered';

/** Ghi chú trên khối lệnh cài: kiến trúc gói APT/DNF (chỉ app có Linux đang làm, HD-0193). */
export function installNote(app: EcoApp): string | undefined {
  return app.pkgArch ? `Gói APT/DNF: ${app.pkgArch}` : undefined;
}

/**
 * Dải màu chính của TỪNG sản phẩm ở mép trên thẻ (tsumind-standards v5.0.0, phiếu STD50 mục MAY):
 * người dùng nhận ra sản phẩm trước khi bấm. Màu lấy lúc build từ `.standards/tokens/products/*.json`
 * (`productAccents.generated.ts`); hai giá trị Sáng/Tối đi qua biến CSS, `.tsu-sp-accent` ở
 * globals.css chọn theo `data-theme`. App chưa có tệp bản sắc thì không có dải - không đoán màu.
 */
function watermarkStyle(app: Pick<EcoApp, 'logo' | 'logoLight'>): React.CSSProperties {
  if (!app.logo) return {};
  return {
    '--wm-dark': `url("${app.logo}")`,
    '--wm-light': `url("${app.logoLight ?? app.logo}")`,
  } as React.CSSProperties;
}

function accentStyle(id: string): React.CSSProperties | undefined {
  // Token đặt id theo tên sản phẩm (`tsulich`), danh bạ bỏ tiền tố (`lich`).
  const c = PRODUCT_PRIMARY[id] ?? PRODUCT_PRIMARY[`tsu${id}`];
  return c ? ({ '--sp-light': c.light, '--sp-dark': c.dark } as React.CSSProperties) : undefined;
}

/** Nơi nút chính dẫn tới; không có trang tải lẫn bản trình duyệt thì thẻ chỉ còn "Xem chi tiết". */
export function hanhDongChinh(
  app: Pick<EcoApp, 'releases' | 'web' | 'website' | 'platforms'>
): { href: string; label: string; icon: 'download' | 'globe' } | null {
  if (app.releases) return { href: app.releases, label: 'Tải về', icon: 'download' };
  if (app.web && app.website)
    return {
      href: app.website,
      label: app.platforms.length ? 'Mở ứng dụng' : 'Mở trang web',
      icon: 'globe',
    };
  return null;
}

export default function EcoAppCard({ app, ban, eager }: Props) {
  const accent = accentStyle(app.id);
  const chinh = hanhDongChinh(app);
  return (
    <article
      data-product-accent={accent ? app.id : undefined}
      style={accent}
      className={`tsu-glow-card tsu-pt tsu-pt-${app.category} ${accent ? 'tsu-sp-accent ' : ''}relative flex h-full min-w-0 flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-line-control`}
    >
      {/* Logo app làm hình chìm (ECO-a): nền CSS, không thêm <img>; độ mờ `--wm-a` qua cổng AA ở categoryPattern.test.ts. */}
      {app.logo && (
        <span className="tsu-wm tsu-wm-logo" aria-hidden="true" style={watermarkStyle(app)} />
      )}
      <div className="flex items-start gap-4">
        <EcoIcon
          name={app.name}
          logo={app.logo}
          logoLight={app.logoLight}
          tint={app.tint}
          icon={app.icon}
          eager={eager}
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-fg text-base leading-snug">
            <a
              href={appPath(app)}
              className="hover:text-link after:absolute after:inset-0 after:rounded-lg after:content-['']"
            >
              {app.name}
            </a>
          </h3>
          <div className="mt-1.5">
            <Badge tone="neutral">{ECO_CATEGORY_LABEL[app.category]}</Badge>
          </div>
        </div>
      </div>

      <p className="mt-4 flex-1 text-sm text-fg-secondary">{app.tagline}</p>

      <div className="mt-4 space-y-2 border-t border-line pt-4">
        <PlatformRow platforms={platformsOf(app)} other={app.otherPlatforms} />
        <PhienBan ban={ban} />
      </div>

      <div className="relative z-10 mt-4 flex flex-wrap gap-2 self-start">
        {chinh && (
          <a href={chinh.href} {...NEW_TAB} className={NUT_CHINH}>
            <Icon name={chinh.icon} size={16} />
            {chinh.label}
            <ExternalArrow />
            <span className="sr-only"> {app.name} (mở tab mới)</span>
          </a>
        )}
        <a href={appPath(app)} className={NUT_PHU}>
          Xem chi tiết
          <span className="sr-only"> {app.name}</span>
        </a>
      </div>
    </article>
  );
}
