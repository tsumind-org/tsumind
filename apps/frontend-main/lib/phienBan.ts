import { ECOSYSTEM_APPS, ECO_GAMES } from '@tsumind/ui';

import type { ChangelogEntry } from './changelog';
import { appHref, entryAnchor } from './changelog';
import { getPair } from './versionsPair';

/**
 * Phiên bản hiện trên trang lấy từ MỘT nguồn: bản kê có chữ ký `versions.json` mà chính các ứng dụng dùng để báo
 * cập nhật. Bản kê không mang ngày; số phiên bản ứng dụng theo dạng `YY.MM.DDNN` nên ngày đọc thẳng từ đó (trò chơi
 * dùng dạng `1.2.0` ⇒ không có ngày).
 * Không đọc được bản kê ⇒ trang vẫn dựng, chỉ thiếu dòng phiên bản; `failed` để trang hẹn dựng lại sớm.
 * Địa chỉ tệp trong bản kê KHÔNG đưa lên giao diện: lối tải là trang tải của website sản phẩm.
 */
export type PhienBan = { version: string; date: string | null };
export type PhienBanMap = Record<string, PhienBan>;

type Channel = { latest?: string; latest_pre?: string; recent?: string[] };
export type BanKe = { products?: Record<string, { channels?: Record<string, Channel> }> };

// Khoá bản kê khác quy tắc `tsu<id>` / `<id>`.
const KHOA: Record<string, string> = {
  trafficmonitor: 'tsutramon',
  lotus: 'lotus-share',
};
const CHO_TOI_DA_MS = 8_000;
/** Trang thiếu phiên bản thì dựng lại sau chừng này giây. */
const THU_LAI_GIAY = 60;

function kenh(ke: BanKe, id: string): Channel | undefined {
  const sp = ke.products ?? {};
  const c = (sp[KHOA[id] ?? `tsu${id}`] ?? sp[id])?.channels;
  return c ? (c.github ?? Object.values(c)[0]) : undefined;
}

/** `26.12.2403` ⇒ `2026-12-24`; không đúng dạng hoặc ngày không có thật ⇒ null. */
export function ngayCuaPhienBan(version: string): string | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{2})\d{2}(?:-|$)/.exec(version);
  if (!m) return null;
  const iso = `20${m[1]}-${m[2]}-${m[3]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

export function phienBanTu(ke: BanKe): PhienBanMap {
  const out: PhienBanMap = {};
  for (const { id } of [...ECOSYSTEM_APPS, ...ECO_GAMES]) {
    const c = kenh(ke, id);
    const version = c?.latest ?? c?.latest_pre;
    if (version) out[id] = { version, date: ngayCuaPhienBan(version) };
  }
  return out;
}

/** Mục nhật ký từ bản kê: các bản gần đây của từng ứng dụng. Bản không suy được ngày thì bỏ. */
export function nhatKyTu(ke: BanKe): ChangelogEntry[] {
  return ECOSYSTEM_APPS.flatMap((a) => {
    const c = kenh(ke, a.id);
    const ban = new Set([...(c?.recent ?? []), ...(c?.latest ? [c.latest] : [])]);
    if (ban.size === 0 && c?.latest_pre) ban.add(c.latest_pre);
    return [...ban].flatMap((version) => {
      const publishedAt = ngayCuaPhienBan(version);
      if (!publishedAt) return [];
      return [
        {
          id: entryAnchor(a.id, version),
          projectSlug: a.id,
          projectName: a.name,
          href: appHref(a.id),
          version,
          publishedAt,
          platforms: [],
          notesMd: '',
          signed: false,
        },
      ];
    });
  });
}

export async function docBanKe(): Promise<{ ke: BanKe; failed: boolean }> {
  let hen: ReturnType<typeof setTimeout> | undefined;
  try {
    const p = await Promise.race([
      getPair(Date.now()),
      new Promise<null>((xong) => {
        hen = setTimeout(() => xong(null), CHO_TOI_DA_MS);
      }),
    ]);
    if (!p) return { ke: {}, failed: true };
    return { ke: JSON.parse(p.body.toString('utf8')) as BanKe, failed: false };
  } catch {
    return { ke: {}, failed: true };
  } finally {
    clearTimeout(hen);
  }
}

/** Nhịp dựng lại của trang có hiện phiên bản: thiếu bản kê thì thử lại sớm, không thì giữ nhịp của trang. */
export const nhipPhienBan = (failed: boolean, revalidate: number): number =>
  failed ? Math.min(THU_LAI_GIAY, revalidate) : revalidate;
