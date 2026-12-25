import { coGoiCai } from '../lib/goiCai';
import React from 'react';
import { Icon, Badge, Logo, ECO_CATEGORY_LABEL, PRODUCT_PRIMARY } from '@tsumind/ui';
import type { EcoApp } from '@tsumind/ui';
import EcoIcon from './EcoIcon';
import InstallCommands from './InstallCommands';
import ExternalArrow from './ExternalArrow';
import SelectCircle, { toggleOnCardClick } from './SelectCircle';
import PlatformRow, { platformsOf } from './PlatformRow';
import EcoRibbon, { ribbonSrLabel } from './EcoRibbon';
import PartnerLink from './PartnerLink';

/**
 * Thẻ một app của hệ sinh thái (danh sách /apps và khối trang chủ).
 *
 * Hai nút ra NGOÀI site đều mở TAB MỚI (`target="_blank"` + `rel="noopener
 * noreferrer"` - thiếu `noopener` thì trang đích điều khiển được tab này qua
 * `window.opener`). Nhãn đọc màn hình nói rõ "mở tab mới", vì mũi tên ↗ chỉ là
 * dấu hiệu thị giác.
 *
 * `selectable` bật ô chọn TRÒN kiểu winstall: chọn nhiều app rồi lấy MỘT lệnh cài gộp
 * theo hệ điều hành (khay ở /apps). Bấm vào vùng trống của thẻ cũng chọn/bỏ chọn.
 *
 * Bố cục thống nhất mọi thẻ sản phẩm (app lẫn trò chơi): đầu thẻ → mô tả → lệnh cài →
 * nút → hàng biểu tượng nền tảng ở ĐÁY thẻ (chủ dự án yêu cầu 13/11/2026), nên các thẻ
 * cùng hàng lưới có hàng nền tảng thẳng hàng nhau.
 *
 * Nhãn OPEN / PRIVATE là DẢI CHÉO GÓC trên phải (`EcoRibbon`, phiếu ECO1-a + ECO2): theo `visibility` của
 * repo GitHub trong bản chụp `contributors.json` (không gọi GitHub lúc chạy). Dưới tên app là dòng tác giả
 * (`AuthorLine`, Phase UX3-m). Thẻ ở MỌI nhãn không có nút/liên kết tới GitHub của hệ
 * (PRODUCT_POLICY 3.10, HD-0220) - dữ liệu danh bạ không mang URL đó, test ecosystem.test.ts canh.
 *
 * Nền thẻ mang hoạ tiết theo danh mục (`tsu-pt tsu-pt-<category>`, Phase UX3-n): vẽ bằng CSS ở `::before`,
 * mờ dần từ góc trên phải - xem khối HOẠ TIẾT THEO THỂ LOẠI ở globals.css.
 */
type Props = {
  app: EcoApp;
  selectable?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
  /** Ẩn khối lệnh cài (trang chủ gọn - lệnh cài chỉ hiện ở /apps, chủ dự án yêu cầu 19/11/2026). */
  hideInstall?: boolean;
  /** Thẻ ở màn đầu: logo tải ngay, không lazy (xem EcoIcon). */
  eager?: boolean;
};

const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const;

/**
 * Dòng tác giả (Phase UX3-m, phiếu 20261203-LO1 mục 2C): "Tác giả" + ẢNH chữ TSUMIND của logo (không
 * gạch chân, đổi bản theo chế độ qua `.tsu-logo-dark/-light`: Tối chữ sáng, Sáng màu gốc; `alt="TsuMIND"`).
 * Nhãn "Độc lập" / "Cộng đồng" đã gỡ khỏi thẻ (chủ dự án 23/12/2026) - đừng dựng lại.
 */
export function AuthorLine() {
  return (
    <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-fg-muted" data-author-row="">
      Tác giả
      <Logo variant="wordmark" size={11} />
    </p>
  );
}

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

export default function EcoAppCard({
  app,
  selectable: selectableProp,
  selected,
  onToggle,
  hideInstall,
  eager,
}: Props) {
  const accent = accentStyle(app.id);
  // Website thuần (Tsu 2015) không có gói cài nào ⇒ không có gì để "Thêm vào lệnh cài".
  const selectable = selectableProp && coGoiCai(app);
  return (
    // Bấm chuột vào vùng trống chỉ là lối tắt; bàn phím dùng nút "Thêm vào lệnh cài" (jsx-a11y).
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <article
      onClick={selectable ? (e) => toggleOnCardClick(e, () => onToggle?.(app.id)) : undefined}
      data-selected={selectable ? Boolean(selected) : undefined}
      data-product-accent={accent ? app.id : undefined}
      style={accent}
      className={`tsu-glow-card tsu-pt tsu-pt-${app.category} ${accent ? 'tsu-sp-accent ' : ''}relative flex min-w-0 flex-col rounded-lg border bg-surface p-5 transition-colors ${
        selectable ? 'cursor-pointer' : ''
      } ${selected ? 'border-primary ring-1 ring-primary' : 'border-line'}`}
    >
      {/* Logo app làm hình chìm (ECO-a): nền CSS, không thêm <img>; độ mờ `--wm-a` qua cổng AA ở categoryPattern.test.ts. */}
      {app.logo && (
        <span className="tsu-wm tsu-wm-logo" aria-hidden="true" style={watermarkStyle(app)} />
      )}
      <EcoRibbon open={app.openSource} />
      <div className="flex items-start gap-4 pr-12">
        <EcoIcon
          name={app.name}
          logo={app.logo}
          logoLight={app.logoLight}
          tint={app.tint}
          icon={app.icon}
          eager={eager}
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-fg text-base leading-snug">
            {/* Trang chi tiết (PG-07). Thẻ là vùng bấm để CHỌN - liên kết nằm ở tên, không bọc cả thẻ. */}
            <a href={`/apps/${app.id}`} className="hover:text-primary hover:underline">
              {app.name}
            </a>
          </h3>
          <AuthorLine />
          <span className="sr-only">{ribbonSrLabel(app.openSource)}</span>
        </div>
      </div>
      <div className="mt-3">
        <Badge tone="neutral">{ECO_CATEGORY_LABEL[app.category]}</Badge>
      </div>

      {/* Mô tả giãn (flex-1): phần trống dồn xuống dưới để nút và hàng nền tảng các thẻ
          cùng hàng thẳng nhau. Dòng "Dựa trên…" đã bỏ khỏi thẻ (chủ dự án 19/11/2026);
          điều kiện giấy phép của dự án gốc giữ ở LICENSE/NOTICE từng repo (phiếu TC1). */}
      <div className="mt-3 flex-1">
        <p className="text-sm text-fg-secondary">{app.tagline}</p>
      </div>

      {!hideInstall && <InstallCommands name={app.name} item={app} note={installNote(app)} />}

      <div className="mt-4 flex flex-wrap gap-2">
        {app.website && (
          <a
            href={app.website}
            {...NEW_TAB}
            className="inline-flex h-8 items-center rounded-md border border-primary-hover bg-primary px-3 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
          >
            Website
            <span className="sr-only"> (mở tab mới)</span>
          </a>
        )}
        <PartnerLink id={app.id} name={app.name} />
        {app.releases && (
          <a
            href={app.releases}
            {...NEW_TAB}
            className={`group inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors ${
              app.website
                ? 'border-line-strong bg-surface text-fg hover:border-line-control hover:bg-hovered'
                : 'border-primary-hover bg-primary text-on-primary hover:bg-primary-hover'
            }`}
          >
            <Icon name="download" size={16} />
            Tải bản mới nhất
            <ExternalArrow />
            <span className="sr-only"> (mở tab mới)</span>
          </a>
        )}
        {selectable && (
          <span className="ml-auto">
            <SelectCircle
              checked={Boolean(selected)}
              onChange={() => onToggle?.(app.id)}
              name={app.name}
            />
          </span>
        )}
      </div>

      <PlatformRow platforms={platformsOf(app)} other={app.otherPlatforms} />
    </article>
  );
}
