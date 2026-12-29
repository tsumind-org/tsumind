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
 * Hàng biểu tượng nền tảng ở ĐÁY thẻ sản phẩm. Mô tả của thẻ giãn (`flex-1`) nên trong
 * lưới các thẻ cao bằng nhau, hàng này của mọi thẻ cùng hàng nằm thẳng nhau ở đáy.
 * `web` = chạy trên trình duyệt (trò chơi web, app có `EcoApp.web`).
 *
 * Chỉ liệt kê nền tảng ĐANG làm (HD-0193) - không có biến thể cho nền tảng đã dừng.
 *
 * `other`: nền tảng CHƯA phát hành mà website sản phẩm vẫn nêu trạng thái (không áp dụng / sắp có) -
 * chữ mờ, nhãn tự viết (`EcoApp.otherPlatforms`).
 */
type Platform = EcoPlatform | 'web';

/** Nền tảng hiện trên thẻ một app: trình duyệt trước (ADR-0009: website đi đầu), rồi nền tảng cài đặt. */
export const platformsOf = (app: Pick<EcoApp, 'platforms' | 'web'>): readonly Platform[] =>
  app.web ? ['web', ...app.platforms] : app.platforms;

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

export default function PlatformRow({
  platforms,
  other = [],
}: {
  platforms: readonly Platform[];
  other?: readonly EcoOtherPlatform[];
}) {
  return (
    <ul
      className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4"
      aria-label="Nền tảng hỗ trợ"
    >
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
