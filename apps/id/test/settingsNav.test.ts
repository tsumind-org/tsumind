/**
 * Khu Cài đặt (UX3-a 5.3a, TDD v2 ST-01..ST-07). Quét NGUỒN: bảng mục `lib/settingsNav.ts` khớp hai chiều với
 * `pages/settings/`, cổng `proxy.ts`, chuyển hướng ở site chính; không còn `confirm()` của trình duyệt.
 */
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import { isGatePath } from '../proxy';
import { SETTINGS_ITEMS, securityNeedsAttention, settingsPath } from '../lib/settingsNav';

const APP = join(__dirname, '..');
const read = (f: string) => readFileSync(join(APP, f), 'utf8');
const pages = readdirSync(join(APP, 'pages/settings')).filter((f) => f.endsWith('.tsx'));

describe('bảng mục Cài đặt', () => {
  test('đúng 8 mục, khoá không trùng', () => {
    expect(SETTINGS_ITEMS).toHaveLength(8);
    expect(new Set(SETTINGS_ITEMS.map((i) => i.key)).size).toBe(8);
  });

  test('mỗi mục có trang, mỗi trang (trừ index) là một mục, và trang khai đúng `active`', () => {
    const keys = SETTINGS_ITEMS.filter((i) => !i.home)
      .map((i) => i.key)
      .sort();
    expect(
      pages
        .filter((f) => f !== 'index.tsx')
        .map((f) => f.replace('.tsx', ''))
        .sort()
    ).toEqual(keys);
    for (const k of keys) {
      const src = read(`pages/settings/${k}.tsx`);
      expect({ k, layout: src.includes(`<SettingsLayout`) }).toEqual({ k, layout: true });
      expect({ k, active: src.includes(`active="${k}"`) }).toEqual({ k, active: true });
    }
    expect(read('pages/settings/index.tsx')).toContain('<SettingsLayout');
  });

  test('cổng mở `/settings` + 8 mục, không mở đường lạ dưới /settings', () => {
    expect(isGatePath('/settings')).toBe(true);
    for (const it of SETTINGS_ITEMS.filter((i) => !i.home))
      expect(isGatePath(settingsPath(it.key))).toBe(true);
    for (const p of [
      '/settings/x',
      '/settings/profile',
      '/settings/profile/x',
      '/settings/appearance',
    ]) {
      expect({ p, gate: isGatePath(p) }).toEqual({ p, gate: false });
    }
  });

  test('site chính chuyển 8 mục sang cổng id. và không giữ trang trùng', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { ID_PAGES } = require('../../frontend-main/next.config.js') as { ID_PAGES: string[] };
    for (const it of SETTINGS_ITEMS.filter((i) => !i.home)) {
      expect(ID_PAGES).toContain(settingsPath(it.key));
      expect(existsSync(join(APP, '../frontend-main/pages', `${settingsPath(it.key)}.tsx`))).toBe(
        false
      );
    }
  });
});

describe('xác nhận + gác phiên', () => {
  test('không trang/component nào của cổng gọi `confirm()` của trình duyệt (ST-07)', () => {
    const files = [
      ...pages.map((f) => `pages/settings/${f}`),
      'components/SettingsLayout.tsx',
      'components/TotpSetupDialog.tsx',
      '../console/components/EmailAliases.tsx',
    ];
    for (const f of files) {
      const src = read(f).replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '');
      expect({ f, confirm: /(^|[^.\w])confirm\(|window\.confirm/.test(src) }).toEqual({
        f,
        confirm: false,
      });
    }
  });

  // MD-09: bật TOTP là hộp ba bước; bước mã dự phòng khoá "Xong" và chặn Escape/bấm nền tới khi tích "đã lưu".
  test('bật TOTP qua hộp nhiều bước, mã dự phòng bắt tích "đã lưu" (MD-09)', () => {
    const dlg = read('components/TotpSetupDialog.tsx');
    expect(dlg).toContain('<QrSvg');
    expect(dlg).toMatch(/disabled=\{!saved\}/);
    expect(dlg).toMatch(/if \(step === 2 && !saved\) return;/);
    const page = read('pages/settings/security.tsx');
    expect(page).toContain('<TotpSetupDialog');
    // Mã dự phòng không còn vẽ trơn trong trang (hiện xong là xong, không gì bắt dừng lại lưu).
    expect(page).not.toMatch(/backupCodes\.map/);
  });

  test('xoá tài khoản bắt gõ lại tên đăng nhập (MD-10)', () => {
    const src = read('pages/settings/privacy.tsx');
    expect(src).toContain('requireText: username');
    expect(src).toContain('id="xoa-tai-khoan"');
  });

  test('gác phiên ở SettingsLayout luôn mang noindex', () => {
    const src = read('components/SettingsLayout.tsx');
    expect(src.match(/<Seo [^>]*noindex/g)?.length).toBeGreaterThanOrEqual(2);
  });

  test('dấu "!" ở Bảo mật chỉ khi chưa có lớp thứ hai nào', () => {
    const base = {
      emailVerified: true,
      totp: false,
      passkeys: 0,
      backupCodesRemaining: null,
      password: { set: true, checkedAt: null, breached: null },
    };
    expect(securityNeedsAttention(null)).toBe(false);
    expect(securityNeedsAttention(base)).toBe(true);
    expect(securityNeedsAttention({ ...base, totp: true })).toBe(false);
    expect(securityNeedsAttention({ ...base, passkeys: 1 })).toBe(false);
  });
});
