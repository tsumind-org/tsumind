import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Layout,
  Icon,
  CommandStrip,
  ECOSYSTEM_APPS,
  ECO_GAMES,
  INSTALL_TARGETS,
  PKG_REPO,
  installCommands,
  installPlan,
} from '@tsumind/ui';
import type { Installable, InstallTarget } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { CHANNELS, ONE_LINERS } from '../lib/installChannels';
import { useGuessedTarget } from '../lib/useGuessedTarget';

// `/install` - cài bằng một lệnh (PG-06, UX3-c2, TDD v2 mục 7.3). Trang TĨNH: dữ liệu là danh mục trong `@tsumind/ui`,
// không gọi backend. Bộ dựng lệnh: hệ điều hành → chọn app → `installPlan()`.
// Đích mặc định đoán theo User-Agent (`lib/useGuessedTarget.ts`): máy chủ luôn vẽ "windows", trình duyệt đổi sau hydrat
// mà không lệch hydrat và không cần setState trong effect.
// `?chon=<id>,<id>` chọn sẵn ứng dụng (liên kết "Thêm vào lệnh cài" ở trang chi tiết); người dùng bấm thì lựa chọn đó thắng.
type Item = Installable & { id: string; name: string };

const MA_GOI_CU = 'tsudev.*'; // TMNC-EXCEPTION: mã gói cũ đã phát hành
const ITEMS: Item[] = [...ECOSYSTEM_APPS, ...ECO_GAMES]
  .map((a) => a as unknown as Item)
  .filter((a) => installCommands(a).length > 0);

const SECTIONS: [id: string, label: string][] = [
  ['dung-lenh', 'Dựng lệnh cài'],
  ['mot-lenh', 'Một lệnh'],
  ['kenh-goi', 'Kênh gói'],
  ['windows-canh-bao', 'Windows cảnh báo'],
  ['android-canh-bao', 'Android cảnh báo'],
  ['tu-kiem', 'Tự kiểm tệp'],
];

const h2 = 'scroll-mt-24 text-xl font-semibold text-fg';
const card = 'rounded-lg border border-line bg-surface p-6 md:p-8';

export default function InstallPage() {
  const guessed = useGuessedTarget();
  const [chosen, setChosen] = useState<InstallTarget | null>(null);
  const { chon } = useRouter().query;
  const [bam, setBam] = useState<string[] | null>(null);
  const picked = useMemo(
    () => bam ?? (typeof chon === 'string' ? chon.split(',') : []),
    [bam, chon]
  );
  const target = chosen ?? guessed;
  const selected = useMemo(() => ITEMS.filter((i) => picked.includes(i.id)), [picked]);
  const plan = installPlan(selected, target);
  const meta = INSTALL_TARGETS.find((t) => t.id === target)!;
  const toggle = (id: string) =>
    setBam(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);

  return (
    <Layout active="/install">
      <Seo
        title="Hướng dẫn cài đặt"
        path="/install"
        description="Cài ứng dụng TsuMIND bằng một lệnh, xử lý cảnh báo của Windows và Android, tự kiểm SHA-256 và chữ ký của tệp tải về."
      />
      <PageHeader
        title="Hướng dẫn cài đặt"
        description="Cài bằng một lệnh, hoặc tải tệp rồi tự kiểm trước khi chạy. Trang này cũng giải thích vì sao Windows và Android có thể cảnh báo, và khi nào không nên cài."
        crumbs={[
          { label: 'Trang chủ', href: '/' },
          { label: 'Ứng dụng', href: '/apps' },
          { label: 'Hướng dẫn cài đặt' },
        ]}
      />
      <div className="mx-auto max-w-5xl space-y-10 px-4 pb-10">
        <nav aria-label="Mục lục">
          <ul className="flex flex-wrap gap-2 text-sm">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-fg-secondary hover:border-line-strong hover:text-fg"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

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
            Thay <code>&lt;tên-gói&gt;</code> bằng tên gói (nhiều gói nối bằng dấu <code>+</code>),
            hoặc <code>list</code> để xem gói có thể cài. Script chỉ gọi winget, Scoop, apt hoặc dnf
            - đọc trước khi chạy.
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
          <p className="mt-2 text-sm text-fg-secondary">
            Mã gói <code className="font-mono">{MA_GOI_CU}</code> cũ vẫn hoạt động cho các bản đã
            cài.
          </p>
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

        <section className={card} aria-labelledby="windows-canh-bao">
          <h2 id="windows-canh-bao" className={h2}>
            Khi Windows cảnh báo
          </h2>
          <div className="mt-3 max-w-3xl space-y-3 text-sm text-fg-secondary">
            <p>
              Tệp cài đặt của TsuMIND không có chứng chỉ ký mã thương mại, nên SmartScreen có thể
              hiện &quot;Windows đã bảo vệ PC của bạn&quot;. Cảnh báo này cho biết Windows chưa nhận
              ra nhà phát hành; nó không kết luận tệp có mã độc hay không.
            </p>
            <ol className="list-decimal space-y-2 pl-5">
              <li>Chỉ dùng tệp tải từ tsumind.com hoặc website của chính ứng dụng.</li>
              <li>
                So SHA-256 của tệp theo mục{' '}
                <a className="text-link underline" href="#tu-kiem">
                  Tự kiểm tệp
                </a>
                . Khác dù một ký tự, hoặc không tìm thấy mã để so, thì đừng chạy.
              </li>
              <li>
                Mã khớp: bấm <strong className="font-semibold text-fg">Thông tin thêm</strong>, xem
                lại tên tệp, rồi bấm <strong className="font-semibold text-fg">Vẫn chạy</strong>.
              </li>
            </ol>
            <p>
              Cài bằng winget hoặc Scoop thì trình quản lý gói tự kiểm SHA-256 trước khi cài, bạn
              không phải so tay.
            </p>
          </div>
        </section>

        <section className={card} aria-labelledby="android-canh-bao">
          <h2 id="android-canh-bao" className={h2}>
            Khi Android cảnh báo
          </h2>
          <div className="mt-3 max-w-3xl space-y-3 text-sm text-fg-secondary">
            <p>
              Android hỏi quyền &quot;cài ứng dụng không rõ nguồn gốc&quot; với mọi tệp APK không
              đến từ cửa hàng ứng dụng.
            </p>
            <ol className="list-decimal space-y-2 pl-5">
              <li>Tải APK từ tsumind.com hoặc website của chính ứng dụng.</li>
              <li>
                So SHA-256 của tệp theo mục{' '}
                <a className="text-link underline" href="#tu-kiem">
                  Tự kiểm tệp
                </a>{' '}
                trước khi cấp quyền. Khác dù một ký tự, hoặc không tìm thấy mã để so, thì đừng cài.
              </li>
              <li>Chỉ cấp quyền cho trình duyệt hoặc trình quản lý tệp bạn đang dùng để cài.</li>
              <li>Cài xong thì tắt lại quyền đó trong Cài đặt của máy.</li>
            </ol>
          </div>
        </section>

        <section className={card} aria-labelledby="tu-kiem">
          <h2 id="tu-kiem" className={h2}>
            Tự kiểm tệp trước khi chạy
          </h2>
          <ol className="mt-4 list-decimal space-y-4 pl-5 text-sm text-fg-secondary">
            <li>
              Tệp cài đặt - tính SHA-256 rồi so với mã công bố cùng bản phát hành: trên trang tải
              của ứng dụng, trong tệp <code className="font-mono">SHA256SUMS</code> đi kèm, hoặc
              trong hộp tải về ở tsumind.com.
              <CommandStrip
                className="mt-2"
                cmd="Get-FileHash .\<tên-tệp> -Algorithm SHA256"
                prompt="PS>"
                copyLabel="Sao chép lệnh tính SHA-256 trên Windows"
                wrap
              />
              <CommandStrip
                className="mt-2"
                cmd="sha256sum <tên-tệp>"
                prompt="$"
                copyLabel="Sao chép lệnh tính SHA-256 trên Linux"
                wrap
              />
              <p className="mt-2">
                Ứng dụng không công bố mã thì đừng chạy tệp tải tay: cài bằng winget, Scoop, APT
                hoặc DNF, các công cụ này tự kiểm mã. Tệp tải từ tsumind.com còn có chữ ký số
                (Ed25519), cách kiểm ở trang{' '}
                <a className="text-link underline" href="/security">
                  An toàn
                </a>
                .
              </p>
            </li>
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
              <p className="mt-2">Băm khớp thì chạy tệp vừa tải trên Windows:</p>
              <CommandStrip
                className="mt-2"
                cmd="& ([scriptblock]::Create((Get-Content -Raw -Encoding UTF8 install.ps1))) <tên-gói>"
                prompt="PS>"
                copyLabel="Sao chép lệnh chạy install.ps1 đã tải về"
                wrap
              />
            </li>
          </ol>
        </section>
      </div>
    </Layout>
  );
}
