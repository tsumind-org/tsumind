import React from 'react';
import {
  Icon,
  ECO_PLATFORM_LABEL,
  ECO_NA_LABEL,
  ECO_SOON_LABEL,
  ECO_BETA_LABEL,
} from '@tsumind/ui';
import type { EcoApp, EcoOtherPlatform, EcoPlatform, IconName } from '@tsumind/ui';

/**
 * Nền tảng của một sản phẩm, MỘT thứ tự trên toàn site: Windows → Android → Linux → Trình duyệt.
 * `web` = chạy trên trình duyệt (trò chơi web, app có `EcoApp.web`).
 *
 * Chỉ liệt kê nền tảng ĐANG làm (HD-0193) - không có biến thể cho nền tảng đã dừng.
 *
 * `other`: nền tảng CHƯA phát hành mà website sản phẩm vẫn nêu trạng thái (không áp dụng / sắp có / thử nghiệm) -
 * chữ mờ, nhãn tự viết (`EcoApp.otherPlatforms`).
 */
export type Platform = EcoPlatform | 'web';

const THU_TU: readonly Platform[] = ['windows', 'android', 'linux', 'web'];

export const xepNenTang = (ds: readonly Platform[]): readonly Platform[] =>
  [...ds].sort((a, b) => THU_TU.indexOf(a) - THU_TU.indexOf(b));

/** Nền tảng hiện trên thẻ một app. */
export const platformsOf = (app: Pick<EcoApp, 'platforms' | 'web'>): readonly Platform[] =>
  xepNenTang(app.web ? [...app.platforms, 'web'] : app.platforms);

const ICON: Record<Platform, IconName> = {
  windows: 'windows',
  android: 'android',
  apple: 'apple',
  linux: 'linux',
  web: 'globe',
};

const LABEL: Record<Platform, string> = { ...ECO_PLATFORM_LABEL, web: 'Trình duyệt' };

const OTHER: Record<EcoOtherPlatform['status'], { label: string; title: string }> = {
  na: { label: ECO_NA_LABEL, title: '' },
  soon: { label: ECO_SOON_LABEL, title: 'Đang phát triển, chưa có bản tải về' },
  beta: { label: ECO_BETA_LABEL, title: 'Đã có bản thử nghiệm, có thể còn lỗi' },
};

type Props = {
  platforms: readonly Platform[];
  other?: readonly EcoOtherPlatform[];
  className?: string;
};

export default function PlatformRow({ platforms, other = [], className = '' }: Props) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-2 ${className}`} aria-label="Nền tảng hỗ trợ">
      {platforms.map((p) => (
        <li key={p} className="inline-flex items-center gap-1.5 text-xs text-fg-secondary">
          <Icon name={ICON[p]} size={14} />
          {LABEL[p]}
        </li>
      ))}
      {other.map((o) => (
        <li
          key={o.label}
          className="inline-flex items-center gap-1.5 text-xs text-fg-muted"
          title={o.status === 'na' ? o.reason : OTHER[o.status].title}
        >
          {o.icons.map((p) => (
            <Icon key={p} name={ICON[p]} size={14} />
          ))}
          {o.label}: {OTHER[o.status].label.toLowerCase()}
        </li>
      ))}
    </ul>
  );
}

/** Bảng nền tảng của trang chi tiết: đủ bốn nền tảng, mỗi dòng một trạng thái bằng CHỮ (không chỉ bằng màu). */
export function BangNenTang({
  app,
}: {
  app: Pick<EcoApp, 'platforms' | 'web' | 'otherPlatforms'>;
}) {
  const co = platformsOf(app);
  return (
    <ul className="divide-y divide-line" aria-label="Nền tảng hỗ trợ">
      {THU_TU.map((p) => {
        const khac = app.otherPlatforms?.find((o) => o.icons.some((i) => i === p));
        const coBan = co.includes(p);
        return (
          <li key={p} className="flex items-center justify-between gap-4 py-2 text-sm">
            <span className="inline-flex items-center gap-2 text-fg-secondary">
              <Icon name={ICON[p]} size={16} />
              {LABEL[p]}
            </span>
            <span className={coBan ? 'font-medium text-fg' : 'text-fg-muted'}>
              {coBan ? 'Có' : khac ? OTHER[khac.status].label : 'Không hỗ trợ'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
