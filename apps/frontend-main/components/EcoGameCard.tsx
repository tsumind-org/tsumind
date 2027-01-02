import React from 'react';
import { Icon, Badge, ECO_PLATFORM_LABEL } from '@tsumind/ui';
import type { EcoGame } from '@tsumind/ui';
import type { PhienBan as Ban } from '../lib/phienBan';
import { NEW_TAB, NUT_CHINH } from './EcoAppCard';
import EcoIcon from './EcoIcon';
import ExternalArrow from './ExternalArrow';
import PhienBan from './PhienBan';
import PlatformRow, { xepNenTang } from './PlatformRow';
import type { Platform } from './PlatformRow';

/**
 * Thẻ một trò chơi (mục "Trò chơi" ở /apps và trang chủ), cùng bố cục với `EcoAppCard`.
 *
 * Trò chơi không có trang chi tiết trên site này nên thẻ có MỘT nút, mở trang của trò ở game.tsumind.com. Nền tảng
 * chưa phát hành (`soon`) chỉ ghi ở hàng nền tảng; trò chưa có bản nào thì nút mời xem giới thiệu. Không nhúng
 * iframe - trò chơi cấm đóng khung. Không liên kết mã nguồn/tổ chức GitHub.
 */
type Props = { game: EcoGame; ban?: Ban };

const ACTION = {
  android: { icon: 'download', label: 'Tải cho Android' },
  windows: { icon: 'download', label: 'Tải cho Windows' },
  web: { icon: 'play', label: 'Chơi ngay' },
} as const;
// Nhiều nền tảng: trang tải tự chọn tệp theo thiết bị, hàng đáy thẻ liệt kê nền tảng.
const MULTI_ACTION = { icon: 'download', label: 'Tải về' } as const;
const SOON_ACTION = { icon: 'info', label: 'Xem giới thiệu' } as const;

export default function EcoGameCard({ game, ban }: Props) {
  const unreleased = game.soon === game.platform;
  const action = unreleased ? SOON_ACTION : game.windows ? MULTI_ACTION : ACTION[game.platform];
  const platforms: Platform[] = [
    game.platform,
    ...(game.windows ? (['windows'] as const) : []),
    ...(game.pkg ? (['linux'] as const) : []),
  ];
  return (
    <article className="tsu-glow-card relative flex h-full min-w-0 flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-line-control">
      <div className="flex items-start gap-4">
        <EcoIcon
          name={game.name}
          logo={game.logo}
          logoLight={game.logoLight}
          tint={game.tint}
          icon={game.icon}
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-fg text-base leading-snug">{game.name}</h3>
          <div className="mt-1.5">
            <Badge tone="neutral">{game.genre}</Badge>
          </div>
        </div>
      </div>

      <p className="mt-4 flex-1 text-sm text-fg-secondary">{game.tagline}</p>

      <div className="mt-4 space-y-2 border-t border-line pt-4">
        <PlatformRow
          platforms={unreleased ? [] : xepNenTang(platforms)}
          other={
            game.soon && [
              { label: ECO_PLATFORM_LABEL[game.soon], icons: [game.soon], status: 'soon' },
            ]
          }
        />
        <PhienBan ban={unreleased ? undefined : ban} />
      </div>

      <a href={game.website} {...NEW_TAB} className={`${NUT_CHINH} mt-4 self-start`}>
        <Icon name={action.icon} size={16} />
        {action.label}
        <ExternalArrow />
        <span className="sr-only"> {game.name} (mở tab mới)</span>
      </a>
    </article>
  );
}
