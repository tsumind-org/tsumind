import { ECOSYSTEM_APPS } from '@tsumind/ui';
import type { PhienBanMap } from './phienBan';

// Tệp riêng, tách khỏi phienBan.ts: phần kia kéo `node:crypto` nên không vào được gói trình duyệt.
/** Bản mới nhất của từng ứng dụng, mới nhất trước (khối "Bản phát hành gần đây" ở trang chủ). */
export function banGanDay(phienBan: PhienBanMap, toiDa = 5) {
  return ECOSYSTEM_APPS.flatMap((app) => {
    const ban = phienBan[app.id];
    return ban?.date ? [{ app, version: ban.version, date: ban.date }] : [];
  })
    .sort((a, b) => b.date.localeCompare(a.date) || a.app.name.localeCompare(b.app.name))
    .slice(0, toiDa);
}
