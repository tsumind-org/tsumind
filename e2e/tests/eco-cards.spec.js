const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');

// Thẻ ứng dụng ở trang chủ và /apps: mỗi thẻ có tên và một nút chính bấm được; axe 0 critical/serious ở CẢ HAI chế độ;
// ở 390 px trang không cuộn ngang.
const MAIN = process.env.E2E_MAIN_URL || publicUrl(loadTopology(), 'main');

// axe-core nạp từ node_modules (CSP chặn script ngoài) - cùng cách console-a11y.spec.js.
const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const useTheme = (ctx, theme) =>
  ctx.addInitScript((t) => {
    try {
      localStorage.setItem('tsudev-theme', t);
    } catch {
      /* chế độ cấm lưu trữ - chế độ mặc định vẫn đo được */
    }
  }, theme);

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

for (const theme of ['dark', 'light']) {
  for (const width of [1280, 390]) {
    test(`thẻ app ${theme} ${width}px: axe sạch, không cuộn ngang`, async ({
      browser,
    }, testInfo) => {
      test.setTimeout(120 * 1000);
      const ctx = await browser.newContext({
        ignoreHTTPSErrors: true,
        viewport: { width, height: 900 },
      });
      await useTheme(ctx, theme);
      const page = await ctx.newPage();
      for (const path of ['/', '/apps']) {
        await page.goto(`${MAIN}${path}`, { waitUntil: 'networkidle' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const cards = page.locator('#he-sinh-thai article, main article');
        expect(await cards.count(), `${path}: có thẻ app`).toBeGreaterThan(0);
        await expect(cards.first().getByRole('heading')).toBeVisible();
        await expect(cards.first().getByRole('link').first()).toBeVisible();
        // Nhãn OPEN/PRIVATE trên thẻ đã gỡ (02/01/2027).
        await expect(cards.getByText(/^(OPEN|PRIVATE)$/)).toHaveCount(0);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, `${path} cuộn ngang ở ${width}px`).toBeLessThanOrEqual(0);
        expect(await axeSerious(page), `${path} (${theme})`).toEqual([]);
        await testInfo.attach(`${theme}-${width}${path.replace(/\//g, '_') || '_'}.png`, {
          body: await page.screenshot({ fullPage: false }),
          contentType: 'image/png',
        });
      }
      await ctx.close();
    });
  }
}
