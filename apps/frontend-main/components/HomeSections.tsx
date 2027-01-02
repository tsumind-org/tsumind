import React from 'react';
import { Button, Icon, SectionHeading, appPath, ECOSYSTEM_APPS, ECO_GAMES } from '@tsumind/ui';
import type { IconName } from '@tsumind/ui';
import { formatDateVN } from '../lib/format';
import type { PhienBanMap } from '../lib/phienBan';
import EcoGameCard from './EcoGameCard';

/** Các khối phụ của trang chủ, đứng sau lưới sản phẩm. Số lượng suy từ danh bạ, không gõ tay. */

const PLATFORMS: { id: 'windows' | 'android' | 'linux' | 'web'; label: string; icon: IconName }[] =
  [
    { id: 'windows', label: 'Windows', icon: 'windows' },
    { id: 'android', label: 'Android', icon: 'android' },
    { id: 'linux', label: 'Linux', icon: 'linux' },
    { id: 'web', label: 'Trình duyệt', icon: 'web' },
  ];

/** Ô chọn theo thiết bị, mở /apps đã lọc sẵn. */
export function PlatformTiles() {
  const tiles = PLATFORMS.map((p) => {
    const { id } = p;
    const n = ECOSYSTEM_APPS.filter((a) => (id === 'web' ? a.web : a.platforms.includes(id)));
    return { ...p, count: n.length };
  }).filter((p) => p.count > 0);
  return (
    <ul className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Ứng dụng theo nền tảng">
      {tiles.map((p) => (
        <li key={p.id}>
          <a
            href={`/apps?nen-tang=${p.id}`}
            className="flex h-full min-h-11 items-center gap-3 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-line-strong"
          >
            <Icon name={p.icon} size={22} />
            <span>
              <span className="block font-medium text-fg">{p.label}</span>
              <span className="block text-sm text-fg-muted">{p.count} ứng dụng</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const SO_BAN = 5;

/** Bản mới nhất của từng ứng dụng, mới nhất trước. */
export function banGanDay(phienBan: PhienBanMap) {
  return ECOSYSTEM_APPS.flatMap((app) => {
    const ban = phienBan[app.id];
    return ban?.date ? [{ app, version: ban.version, date: ban.date }] : [];
  })
    .sort((a, b) => b.date.localeCompare(a.date) || a.app.name.localeCompare(b.app.name))
    .slice(0, SO_BAN);
}

const CHECKS = [
  'Tải từ tsumind.com hoặc website của chính ứng dụng.',
  'Tính SHA-256 của tệp và so với mã công bố cùng bản phát hành.',
  'Mã khớp thì cài. Mã khác dù một ký tự thì xoá tệp.',
];

export function ReleasesAndTrust({ phienBan }: { phienBan: PhienBanMap }) {
  const recent = banGanDay(phienBan);
  return (
    <div className={`grid gap-x-10 gap-y-10 py-10 ${recent.length ? 'lg:grid-cols-2' : ''}`}>
      {recent.length > 0 && (
        <section>
          <SectionHeading
            title="Bản phát hành gần đây"
            action={
              <Button as="a" href="/changelog" variant="ghost" size="sm">
                Xem nhật ký →
              </Button>
            }
          />
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {recent.map(({ app, version, date }) => (
              <li key={app.id}>
                <a
                  href={appPath(app)}
                  className="flex min-h-11 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 hover:bg-hovered"
                >
                  <span className="font-medium text-fg">{app.name}</span>
                  <span className="text-sm text-fg-muted">
                    <span className="font-mono">{version}</span> ·{' '}
                    <time dateTime={date}>{formatDateVN(date)}</time>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <SectionHeading title="Kiểm tra tệp trước khi cài" />
        <ol className="list-decimal space-y-3 rounded-lg border border-line bg-surface py-5 pl-10 pr-5 text-fg-secondary">
          {CHECKS.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <a
            className="inline-flex min-h-11 items-center text-link underline"
            href="/install#tu-kiem"
          >
            Lệnh kiểm trên Windows và Linux
          </a>
          <a className="inline-flex min-h-11 items-center text-link underline" href="/security">
            Bằng chứng an toàn
          </a>
        </p>
      </section>
    </div>
  );
}

export function HomeGames({ phienBan }: { phienBan: PhienBanMap }) {
  return (
    <section className="py-10">
      <SectionHeading
        title="Trò chơi"
        action={
          <Button as="a" href="/apps#tro-choi" variant="ghost" size="sm">
            Xem tất cả →
          </Button>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ECO_GAMES.slice(0, 3).map((g) => (
          <EcoGameCard key={g.id} game={g} ban={phienBan[g.id]} />
        ))}
      </div>
    </section>
  );
}
