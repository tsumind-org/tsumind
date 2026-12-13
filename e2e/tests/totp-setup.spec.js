const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');
const { signIn } = require('./helpers/login');

// UX3-a 5.3b-2 (TDD v2 MD-09): bật TOTP là MỘT hộp thoại ba bước - quét QR → nhập mã → lưu mã dự phòng.
// Đi trọn bằng đường của người dùng thật trên cổng `id.` với `alice` (MEMBER, seed không có TOTP), ở 390 px cả hai
// chế độ, rồi TẮT lại qua đúng giao diện (mật khẩu + hộp xác nhận + xác thực lại) để tài khoản seed trở về như cũ.
//
// Điều canh: mã sai giữ ở bước 2 kèm lỗi; bước cuối khoá "Xong" và Escape KHÔNG đóng hộp tới khi tích "đã lưu"
// (mã dự phòng chỉ hiện một lần); axe 0 critical/serious trong hộp; không cuộn ngang.
const topo = loadTopology();
const MAIN = (process.env.E2E_MAIN_URL || publicUrl(topo, 'main')).replace(/\/+$/, '');
const ID = (process.env.E2E_ID_URL || publicUrl(topo, 'id')).replace(/\/+$/, '');
const DEV_PASSWORD = process.env.DEV_SEED_PASSWORD || 'tsudev-dev-2026!';

const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

// Mã tính bằng CHÍNH hàm của auth-service (như helpers/login.js), không cài lại thuật toán ở đây.
const totpCode = (secret) =>
  require(path.resolve(__dirname, '../../services/auth-service/dist/totp')).totpCode(secret);

const axeSerious = async (page) => {
  await page.addScriptTag({ content: AXE_SOURCE });
  return page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return r.violations
      .filter((v) => v.impact === 'critical' || v.impact === 'serious')
      .map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
  });
};

const noHorizontalScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe.configure({ mode: 'serial' });

for (const theme of ['dark', 'light']) {
  test(`bật rồi tắt TOTP qua hộp ba bước (${theme}, 390 px)`, async ({ browser }) => {
    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 390, height: 844 },
    });
    await ctx.addInitScript((t) => {
      try {
        localStorage.setItem('tsudev-theme', t);
      } catch {
        /* chế độ cấm lưu trữ - chế độ mặc định vẫn đo được */
      }
    }, theme);
    const page = await ctx.newPage();
    await signIn(page, MAIN, 'alice');
    await page.goto(`${ID}/settings/security`, { waitUntil: 'networkidle' });

    // Bước 1: QR + khoá nhập tay.
    await page.getByRole('button', { name: 'Bật xác thực hai bước' }).last().click();
    const dialog = page.getByRole('dialog', { name: /Bật xác thực hai bước - bước 1\/3/ });
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByRole('img', { name: /Mã QR/ })).toBeVisible();
    const secret = (await dialog.locator('p.font-mono').innerText()).trim();
    expect(secret).toMatch(/^[A-Z2-7]{16,}$/);
    expect(await axeSerious(page)).toEqual([]);
    expect(await noHorizontalScroll(page)).toBe(true);

    // Bước 2: mã sai ⇒ ở lại kèm lỗi; mã đúng ⇒ sang bước 3.
    await dialog.getByRole('button', { name: 'Tiếp' }).click();
    const step2 = page.getByRole('dialog', { name: /bước 2\/3/ });
    await expect(step2.getByLabel('Mã 6 chữ số')).toBeFocused();
    await step2.getByLabel('Mã 6 chữ số').fill('12');
    await step2.getByRole('button', { name: 'Xác nhận' }).click();
    await expect(step2.getByRole('alert')).toContainText('6 chữ số');
    await step2.getByLabel('Mã 6 chữ số').fill(totpCode(secret));
    await step2.getByRole('button', { name: 'Xác nhận' }).click();

    // Bước 3: mười mã; "Xong" khoá và Escape không đóng tới khi tích "đã lưu".
    const step3 = page.getByRole('dialog', { name: /bước 3\/3/ });
    await expect(step3).toBeVisible({ timeout: 15000 });
    await expect(step3.locator('ul li')).toHaveCount(10);
    const done = step3.getByRole('button', { name: 'Xong' });
    await expect(done).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(step3).toBeVisible();
    expect(await axeSerious(page)).toEqual([]);
    expect(await noHorizontalScroll(page)).toBe(true);
    await step3.getByRole('checkbox', { name: /đã lưu mã dự phòng/ }).check();
    await done.click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Đã bật xác thực hai bước.')).toBeVisible();
    // Mã dự phòng không còn nằm lại trong trang sau khi đóng hộp.
    await expect(page.locator('ul.font-mono li')).toHaveCount(0);

    // Tắt lại qua giao diện: mật khẩu → hộp xác nhận → xác thực lại bằng TOTP.
    await page.fill('#disable-pw', DEV_PASSWORD);
    await page.getByRole('button', { name: 'Tắt 2FA' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Tắt 2FA' }).click();
    const stepUp = page.getByRole('dialog', { name: 'Xác thực lại' });
    await stepUp.getByLabel('Mã TOTP').fill(totpCode(secret));
    await stepUp.getByRole('button', { name: 'Xác nhận' }).click();
    await expect(page.getByText('Đã tắt xác thực hai bước.')).toBeVisible({ timeout: 15000 });
    await ctx.close();
  });
}
