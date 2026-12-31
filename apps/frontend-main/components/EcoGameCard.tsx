import React from 'react';
import { Icon, Badge, ECO_PLATFORM_LABEL } from '@tsumind/ui';
import type { EcoGame } from '@tsumind/ui';
import EcoIcon from './EcoIcon';
import InstallCommands from './InstallCommands';
import ExternalArrow from './ExternalArrow';
import SelectCircle, { toggleOnCardClick } from './SelectCircle';
import PlatformRow from './PlatformRow';
import PartnerLink from './PartnerLink';
import EcoRibbon, { ribbonSrLabel } from './EcoRibbon';

/**
 * Thẻ một trò chơi của hệ sinh thái (mục "Trò chơi" ở /apps).
 *
 * Bản cài (Android, Windows): nút chính mở trang tải ở game.tsumind.com; bản chưa phát hành (`soon`) thì nút
 * chỉ mời xem giới thiệu. Game web: nút chính mở tab mới để chơi. Game đã có bản
 * cài máy tính trong kho pkg.tsumind.com (`pkg`) thì hiện thêm khối lệnh APT/DNF
 * (phiếu 20261113-01) và CHỌN ĐƯỢC như thẻ app để vào lệnh cài gộp. Không nhúng
 * iframe - game cấm đóng khung (`frame-ancestors 'self'`). Repo private ⇒ nhãn PRIVATE (ECO2,
 * PRODUCT_POLICY 3.7.7): chỉ giới thiệu, không link mã nguồn/tổ chức GitHub. Bố cục giống `EcoAppCard` (hàng nền tảng ở đáy thẻ).
 */
type Props = {
  game: EcoGame;
  selected?: boolean;
  onToggle?: (id: string) => void;
};

const ACTION = {
  android: { icon: 'download', label: 'Tải cho Android' },
  windows: { icon: 'download', label: 'Tải cho Windows' },
  web: { icon: 'play', label: 'Chơi ngay' },
} as const;
const SOON_ACTION = { icon: 'info', label: 'Xem giới thiệu' } as const;

export default function EcoGameCard({ game, selected, onToggle }: Props) {
  const selectable = Boolean(game.pkg && onToggle);
  const action = game.soon ? SOON_ACTION : ACTION[game.platform];
  return (
    // Bấm chuột vào vùng trống chỉ là lối tắt; bàn phím dùng nút "Thêm vào lệnh cài".
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <article
      onClick={selectable ? (e) => toggleOnCardClick(e, () => onToggle?.(game.id)) : undefined}
      data-selected={selectable ? Boolean(selected) : undefined}
      className={`tsu-glow-card relative flex min-w-0 flex-col rounded-lg border bg-surface p-5 transition-colors ${
        selectable ? 'cursor-pointer' : ''
      } ${selected ? 'border-primary ring-1 ring-primary' : 'border-line'}`}
    >
      <EcoRibbon open={game.openSource} />
      <div className="flex items-start gap-4 pr-12">
        <EcoIcon
          name={game.name}
          logo={game.logo}
          logoLight={game.logoLight}
          tint={game.tint}
          icon={game.icon}
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-fg text-base leading-snug">
            {game.name}
            <span className="sr-only">{ribbonSrLabel(game.openSource)}</span>
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">{game.genre}</Badge>
          </div>
        </div>
      </div>

      <p className="mt-3 flex-1 text-sm text-fg-secondary">{game.tagline}</p>

      <InstallCommands
        name={game.name}
        item={game}
        note={game.pkgArch && `Bản cài máy tính · ${game.pkgArch}`}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a
          href={game.website}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex h-8 items-center gap-1.5 rounded-md border border-primary-hover bg-primary px-3 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
        >
          <Icon name={action.icon} size={16} />
          {action.label}
          <ExternalArrow />
          <span className="sr-only"> {game.name} (mở tab mới)</span>
        </a>
        <PartnerLink id={game.id} name={game.name} />
        {selectable && (
          <span className="ml-auto">
            <SelectCircle
              checked={Boolean(selected)}
              onChange={() => onToggle?.(game.id)}
              name={game.name}
            />
          </span>
        )}
      </div>

      {game.soon && game.platform !== 'web' ? (
        <PlatformRow
          platforms={[]}
          other={[
            {
              label: ECO_PLATFORM_LABEL[game.platform],
              icons: [game.platform],
              status: 'soon',
            },
          ]}
        />
      ) : (
        <PlatformRow platforms={game.pkg ? [game.platform, 'linux'] : [game.platform]} />
      )}
    </article>
  );
}
