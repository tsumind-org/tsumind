import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Layout,
  Icon,
  CommandStrip,
  ECOSYSTEM_APPS,
  ECO_GAMES,
  INSTALL_TARGETS,
  PKG_REPO,
  guessInstallTarget,
  installCommands,
  installPlan,
} from '@tsumind/ui';
import type { Installable, InstallTarget } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { CHANNELS, ONE_LINERS, SOURCES } from '../lib/installChannels';

// `/install` - cài bằng một lệnh (PG-06, UX3-c2, TDD v2 mục 7.3). Trang TĨNH: dữ liệu là danh mục trong `@tsumind/ui`,
// không gọi backend. Bộ dựng lệnh: hệ điều hành → chọn app → `installPlan()` (cùng hàm với khay ở `/apps`).
// Đích mặc định đoán theo User-Agent qua `useSyncExternalStore`: máy chủ luôn vẽ "windows", trình duyệt đổi sau hydrat
// mà không lệch hydrat và không cần setState trong effect.
type Item = Installable & { id: string; name: string };

const ITEMS: Item[] = [...ECOSYSTEM_APPS, ...ECO_GAMES]
  .map((a) => a as unknown as Item)
  .filter((a) => installCommands(a).length > 0);

const noop = () => () => {};
const useGuessedTarget = () =>
  useSyncExternalStore<InstallTarget>(
    noop,
    () => guessInstallTarget(navigator.userAgent),
    () => 'windows'
  );

const h2 = 'text-xl font-semibold text-fg';
const card = 'rounded-lg border border-line bg-surface p-6 md:p-8';

export default function InstallPage() {
  const guessed = useGuessedTarget();
  const [chosen, setChosen] = useState<InstallTarget | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const target = chosen ?? guessed;
  const selected = useMemo(() => ITEMS.filter((i) => picked.includes(i.id)), [picked]);
  const plan = installPlan(selected, target);
  const meta = INSTALL_TARGETS.find((t) => t.id === target)!;
  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <Layout>
      <Seo
        title="Cài bằng một lệnh"
        description="Cài và cập nhật ứng dụng TsuMIND bằng winget, Scoop, APT hoặc DNF - một lệnh, gói đã kiểm SHA-256 và chữ ký."
      />
      <PageHeader
        title="Cài bằng một lệnh"
        description="Mọi gói dựng từ đúng tệp đã phát hành trên GitHub, kèm SHA-256; trình quản lý gói tự kiểm trước khi cài. Thêm nguồn TsuMIND một lần, sau đó cài và cập nhật như mọi phần mềm khác."
        crumbs={[
          { label: 'Trang chủ', href: '/' },
          { label: 'Ứng dụng', href: '/apps' },
          { label: 'Cài bằng một lệnh' },
        ]}
      />
      <div className="mx-auto max-w-5xl space-y-10 px-4 pb-10">
        <section className={card} aria-labelledby="dung-lenh">
          <h2 id="dung-lenh" className={h2}>
            Dựng lệnh cài
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-fg-secondary">
            Chọn hệ điều hành và các ứng dụng muốn cài - nhận một dòng lệnh duy nhất để dán vào
            terminal.
          </p>
          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-fg">1. Hệ điều hành</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {INSTALL_TARGETS.map((t) => (
                <label
                  key={t.id}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm ${
                    t.id === target
                      ? 'border-primary bg-subtle text-fg'
                      : 'border-line text-fg-secondary hover:border-line-strong hover:text-fg'
                  }`}
                >
                  <input
                    type="radio"
                    name="os"
                    value={t.id}
                    checked={t.id === target}
                    onChange={() => setChosen(t.id)}
                    className="accent-primary"
                  />
                  <Icon name={t.icon} size={16} />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="text-sm font-medium text-fg">2. Ứng dụng</legend>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ITEMS.map((i) => (
                <li key={i.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line px-3 text-sm text-fg hover:border-line-strong">
                    <input
                      type="checkbox"
                      checked={picked.includes(i.id)}
                      onChange={() => toggle(i.id)}
                      className="accent-primary"
                    />
                    {i.name}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          <div className="mt-5" aria-live="polite">
            <p className="text-sm font-medium text-fg">
              3. Lệnh cho {meta.label}{' '}
              <span className="font-normal text-fg-muted">({meta.shell})</span>
            </p>
            {plan.cmd ? (
              <CommandStrip
                className="mt-2"
                cmd={plan.cmd}
                display={plan.steps.join('\n')}
                prompt={target === 'windows' ? 'PS>' : '$'}
                copyLabel={`Sao chép lệnh cài cho ${meta.label}`}
                wrap
              />
            ) : (
              <p className="mt-2 text-sm text-fg-muted">
                {selected.length === 0
                  ? 'Chưa chọn ứng dụng nào.'
                  : `Chưa có ứng dụng đã chọn nào cài được bằng lệnh trên ${meta.label}.`}
              </p>
            )}
            {plan.missing.length > 0 && plan.cmd && (
              <p className="mt-2 text-xs text-fg-muted">
                Không có trên {meta.label}: {plan.missing.join(', ')}.
              </p>
            )}
          </div>
        </section>

        <section className={card} aria-labelledby="mot-lenh">
          <h2 id="mot-lenh" className={h2}>
            Một lệnh cho mọi máy
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-fg-secondary">
            Thay <code>&lt;tên-gói&gt;</code> bằng tên gói (nhiều gói cách nhau dấu cách), hoặc{' '}
            <code>--list</code> (Windows: <code>-List</code>) để xem gói có thể cài. Script chỉ gọi
            winget, Scoop, apt hoặc dnf - đọc trước khi chạy.
          </p>
          <ul className="mt-4 space-y-4">
            {ONE_LINERS.map((o) => (
              <li key={o.os}>
                <p className="mb-1.5 text-sm text-fg">
                  {o.os} <span className="text-fg-muted">({o.shell})</span> ·{' '}
                  <a href={o.script} className="text-link underline">
                    xem script
                  </a>{' '}
                  ·{' '}
                  <a href={`${o.script}.sha256`} className="text-link underline">
                    SHA-256
                  </a>
                </p>
                <CommandStrip
                  cmd={o.cmd}
                  prompt={o.prompt}
                  copyLabel={`Sao chép lệnh cài một dòng cho ${o.os}`}
                  wrap
                />
              </li>
            ))}
          </ul>
        </section>

        <section className={card} aria-labelledby="kenh-goi">
          <h2 id="kenh-goi" className={h2}>
            Thêm nguồn từng kênh
          </h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {CHANNELS.map((c) => (
              <li key={c.name} className="min-w-0">
                <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-fg">
                  <Icon name={c.icon} size={16} />
                  {c.name}
                  <span className="text-xs font-normal text-fg-muted">· {c.os}</span>
                </p>
                <CommandStrip cmd={c.setup} copyLabel={`Sao chép lệnh thêm nguồn ${c.name}`} wrap />
                <p className="mt-1.5 text-xs text-fg-muted">{c.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={card} aria-labelledby="tu-kiem">
          <h2 id="tu-kiem" className={h2}>
            Tự kiểm trước khi tin
          </h2>
          <ol className="mt-4 list-decimal space-y-4 pl-5 text-sm text-fg-secondary">
            <li>
              Khoá ký kho APT/DNF - vân tay phải đúng:
              <code className="mt-1 block break-all font-mono text-fg">{PKG_REPO.fingerprint}</code>
              <CommandStrip
                className="mt-2"
                cmd={`curl -fsSL ${PKG_REPO.keyring} | gpg --show-keys`}
                prompt="$"
                copyLabel="Sao chép lệnh xem vân tay khoá"
                wrap
              />
            </li>
            <li>
              Script cài một dòng - so SHA-256 với tệp <code>.sha256</code> công bố cạnh nó:
              <CommandStrip
                className="mt-2"
                cmd="curl -fsSLO https://tsumind.com/install.sh && curl -fsSL https://tsumind.com/install.sh.sha256 && sha256sum install.sh"
                prompt="$"
                copyLabel="Sao chép lệnh kiểm SHA-256 trên Linux"
                wrap
              />
              <CommandStrip
                className="mt-2"
                cmd="irm https://tsumind.com/install.ps1 -OutFile install.ps1; irm https://tsumind.com/install.ps1.sha256; (Get-FileHash install.ps1 -Algorithm SHA256).Hash"
                prompt="PS>"
                copyLabel="Sao chép lệnh kiểm SHA-256 trên Windows"
                wrap
              />
            </li>
            <li>
              Mã nguồn kho gói:{' '}
              {SOURCES.map(([label, href], i) => (
                <React.Fragment key={href}>
                  {i > 0 && ', '}
                  <a
                    href={href}
                    className="text-link underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {label}
                    <span className="sr-only"> (mở tab mới)</span>
                  </a>
                </React.Fragment>
              ))}
              .
            </li>
          </ol>
        </section>
      </div>
    </Layout>
  );
}
