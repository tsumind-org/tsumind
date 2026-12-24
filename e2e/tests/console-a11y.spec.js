const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');
const { signIn } = require('./helpers/login');

// axe + ảnh chụp cho các trang của trạm điều hành ở cả hai chế độ giao diện.
const MAIN = process.env.E2E_MAIN_URL || publicUrl(loadTopology(), 'main');
const CONSOLE = process.env.E2E_CONSOLE_URL || publicUrl(loadTopology(), 'console');

// axe-core nạp từ node_modules và tiêm vào trang - không qua CDN (CSP của site
// chặn script ngoài, và CI không nên phụ thuộc mạng ngoài cho một phép đo).
const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const THEMES = ['dark', 'light'];

// Đặt chế độ TRƯỚC KHI VẼ, đúng như script chống nháy đọc lựa chọn đã lưu.
const useTheme = (ctx, theme) =>
  ctx.addInitScript((t) => {
    try {
      localStorage.setItem('tsudev-theme', t);
    } catch {
      /* trang chạy ở chế độ cấm lưu trữ - chế độ mặc định vẫn đo được */
    }
  }, theme);

/** Lỗi axe mức critical/serious (WCAG A/AA) - rỗng là đạt. */
const axeSerious = async (page) => {
  await page.addScriptTag({ content: AXE_SOURCE });
  const violations = await page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return r.violations
      .filter((v) => v.impact === 'critical' || v.impact === 'serious')
      .map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
      }));
  });
  return violations;
};

// Ảnh chụp + axe cho MỌI trang điều hành ở CẢ HAI chế độ. Ảnh là tệp đính kèm của báo
// cáo (người duyệt xem), không so pixel - phông chữ máy CI khác máy dev.
for (const theme of THEMES) {
  test(`Console ${theme}: axe 0 critical/serious + ảnh chụp`, async ({ browser }, testInfo) => {
    test.setTimeout(120 * 1000);
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    await useTheme(ctx, theme);
    const page = await ctx.newPage();
    await signIn(page, MAIN, 'tsumind');

    for (const path of [
      '/',
      '/moderation',
      '/projects',
      '/release-security',
      '/accounts',
      '/security',
    ]) {
      await page.goto(`${CONSOLE}${path}`, { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      // Trang đã vẽ nội dung đăng nhập (không phải khung chờ phiên).
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('status', { name: 'Đang tải' })).toHaveCount(0);
      const found = await axeSerious(page);
      expect(found, `${path} (${theme})`).toEqual([]);
      await testInfo.attach(`${theme}${path.replace(/\//g, '_')}.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    }
    await ctx.close();
  });
}
