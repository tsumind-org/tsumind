const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');
const { signIn } = require('./helpers/login');

// Nghiệm thu Phase TEAM (docs/PLAN.md): hồ sơ công khai CHỈ TỰ BẬT, mặc định tắt, chỉ AUTHOR+.
// Đi trọn vòng bằng đường của người dùng thật: /settings/profile → bật + lưu → /people/<u> 200 và có ở /gioi-thieu →
// tắt + lưu → /people/<u> 404 (không lộ sự tồn tại tài khoản). `next dev` chạy getStaticProps mỗi lượt nên ISR
// 1 giờ của production không che kết quả ở đây; nhịp cache production canh bằng test/isrPages.test.ts.
const MAIN = process.env.E2E_MAIN_URL || publicUrl(loadTopology(), 'main');

// axe-core nạp từ node_modules và tiêm vào trang - không qua CDN (CSP chặn script ngoài).
const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const THEMES = ['dark', 'light'];

const applyTheme = (ctx, theme) =>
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

const toggle = (page) => page.getByRole('checkbox', { name: /Hiện hồ sơ công khai/ });

/** Đặt công tắc + giới thiệu rồi bấm Lưu của thanh dính; chờ thông báo đã lưu. */
const saveProfile = async (page, { isPublic, bio }) => {
  await page.goto(`${MAIN}/settings/profile`, { waitUntil: 'networkidle' });
  await expect(toggle(page)).toBeEnabled({ timeout: 15000 });
  if (bio !== undefined) await page.fill('#bio', bio);
  if ((await toggle(page).isChecked()) !== isPublic) await toggle(page).click();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByText('Đã lưu hồ sơ.')).toBeVisible({ timeout: 15000 });
};

test.describe.configure({ mode: 'serial' });

test('MEMBER: công tắc vô hiệu, hồ sơ trả 404', async ({ browser }) => {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await signIn(page, MAIN, 'alice');
  await page.goto(`${MAIN}/settings/profile`, { waitUntil: 'networkidle' });
  await expect(page.locator('#ho-so-dieu-kien')).toBeVisible({ timeout: 15000 });
  await expect(toggle(page)).toBeDisabled();
  await expect(toggle(page)).not.toBeChecked();

  const res = await page.goto(`${MAIN}/people/alice`);
  expect(res.status()).toBe(404);
  // `notFound` vẽ trang 404 CHUNG của site - giống hệt một đường không tồn tại, nên không lộ tài khoản có hay không.
  const missing = await page.goto(`${MAIN}/people/khong-ton-tai-e2e-${Date.now()}`);
  expect(missing.status()).toBe(404);
  await expect(page.getByText('@alice')).toHaveCount(0);
  await ctx.close();
});

test('AUTHOR: bật ⇒ 200 + có ở /gioi-thieu (axe), tắt ⇒ 404', async ({ browser }) => {
  test.setTimeout(150 * 1000);
  const bio = `Giới thiệu E2E ${Date.now()}`;
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await signIn(page, MAIN, 'bob');
  try {
    await saveProfile(page, { isPublic: true, bio });

    const res = await page.goto(`${MAIN}/people/bob`, { waitUntil: 'networkidle' });
    expect(res.status()).toBe(200);
    await expect(page.getByText(bio)).toBeVisible();

    await page.goto(`${MAIN}/gioi-thieu`, { waitUntil: 'networkidle' });
    await expect(page.locator('a[href="/people/bob"]')).toBeVisible();

    for (const theme of THEMES) {
      const tctx = await browser.newContext({ ignoreHTTPSErrors: true });
      await applyTheme(tctx, theme);
      const tp = await tctx.newPage();
      for (const path of ['/gioi-thieu', '/people/bob']) {
        await tp.goto(`${MAIN}${path}`, { waitUntil: 'networkidle' });
        expect(await axeSerious(tp), `${path} (${theme})`).toEqual([]);
      }
      await tctx.close();
      await applyTheme(ctx, theme);
      await page.goto(`${MAIN}/settings/profile`, { waitUntil: 'networkidle' });
      await expect(toggle(page)).toBeEnabled({ timeout: 15000 });
      expect(await axeSerious(page), `/settings/profile (${theme})`).toEqual([]);
    }

    await saveProfile(page, { isPublic: false });
    const gone = await page.goto(`${MAIN}/people/bob`);
    expect(gone.status()).toBe(404);
    await page.goto(`${MAIN}/gioi-thieu`, { waitUntil: 'networkidle' });
    await expect(page.locator('a[href="/people/bob"]')).toHaveCount(0);
  } finally {
    // Trả bob về mặc định (tắt) dù test hỏng giữa chừng - các spec khác không được thấy hồ sơ bật.
    // `fetch` CHẠY TRONG TRANG (cùng origin, mang cookie phiên); route sửa ghi đè cả tên + giới thiệu nên gửi lại
    // đúng giá trị đang có, chỉ đổi công tắc.
    await page
      .evaluate(async () => {
        const call = (path, body) =>
          fetch(`/api/account/${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }).then((r) => r.json());
        const p = await call('profile/get', {});
        await call('profile/update', {
          displayName: p.displayName ?? '',
          bio: p.bio ?? '',
          profilePublic: false,
        });
      })
      .catch(() => {});
    await ctx.close();
  }
});
