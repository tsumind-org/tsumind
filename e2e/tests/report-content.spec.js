const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');
const { signIn } = require('./helpers/login');

// Nghiệm thu Phase BCND (docs/PLAN.md, ADR-0009): người đọc báo cáo qua hộp thoại nổi ⇒ MODERATOR+ thấy ở trang
// /moderation của console ⇒ đóng báo cáo kèm ghi chú. Turnstile ở chế độ thử: dev không đặt TURNSTILE_SECRET_KEY nên
// máy chủ bỏ qua kiểm (cùng chính sách auth-service) và widget không vẽ (không có site key).
const MAIN = process.env.E2E_MAIN_URL || publicUrl(loadTopology(), 'main');
const CONSOLE = process.env.E2E_CONSOLE_URL || publicUrl(loadTopology(), 'console');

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

const stamp = Date.now();
const SLUG = `e2e-bao-cao-${stamp}`;
let prisma;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  ({ prisma } = require('@tsumind/db'));
  // Dự án riêng mỗi lần chạy (trang bài viết gỡ 24/12/2026): báo cáo trùng (cùng IP + đích + lý do trong 24 giờ) không tạo bản ghi mới.
  await prisma.project.create({
    data: { slug: SLUG, name: `Dự án báo cáo E2E ${stamp}`, summary: 'Nội dung thử.' },
  });
});

test.afterAll(async () => {
  await prisma.contentReport.deleteMany({ where: { targetSlug: SLUG } });
  await prisma.project.updateMany({ where: { slug: SLUG }, data: { deletedAt: new Date() } });
});

for (const theme of THEMES) {
  test(`hộp thoại báo cáo: axe 0 critical/serious, 390px không cuộn ngang (${theme})`, async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 390, height: 800 },
    });
    await applyTheme(ctx, theme);
    const page = await ctx.newPage();
    await page.goto(`${MAIN}/projects/${SLUG}`, { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: 'Báo cáo nội dung' }).click();
    await expect(page.getByRole('dialog', { name: 'Báo cáo nội dung' })).toBeVisible();
    expect(await axeSerious(page)).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
    // Esc đóng hộp thoại.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await ctx.close();
  });
}

test('báo cáo từ trang dự án ⇒ hiện ở /moderation ⇒ đóng kèm ghi chú', async ({ browser }) => {
  test.setTimeout(120 * 1000);
  // 1) Người đọc ẩn danh gửi báo cáo.
  const reader = await browser.newContext({ ignoreHTTPSErrors: true });
  const rp = await reader.newPage();
  await rp.goto(`${MAIN}/projects/${SLUG}`, { waitUntil: 'networkidle' });
  await rp.getByRole('link', { name: 'Báo cáo nội dung' }).click();
  const dlg = rp.getByRole('dialog', { name: 'Báo cáo nội dung' });
  await expect(dlg).toBeVisible();
  const submit = dlg.getByRole('button', { name: 'Gửi báo cáo' });
  await expect(submit).toBeDisabled();
  await dlg.getByLabel('Lý do').selectOption('SPAM');
  await dlg.getByLabel('Mô tả chi tiết').fill(`Liên kết quảng cáo không liên quan ${stamp}`);
  await dlg.getByRole('checkbox').check();
  await submit.click();
  const done = rp.getByRole('dialog', { name: 'Đã nhận báo cáo' });
  await expect(done).toBeVisible({ timeout: 15000 });
  const code = (await done.locator('strong').innerText()).trim();
  expect(code).toMatch(/^BC-[A-Z2-9]{6}$/);
  await reader.close();

  // 2) MODERATOR+ (tsumind là OWNER, có TOTP) thấy ở console.
  const mod = await browser.newContext({ ignoreHTTPSErrors: true });
  const mp = await mod.newPage();
  await signIn(mp, MAIN, 'tsumind');
  await mp.goto(`${CONSOLE}/moderation?q=${code}`, { waitUntil: 'networkidle' });
  await expect(mp.getByRole('heading', { name: 'Báo cáo nội dung', level: 1 })).toBeVisible();
  await mp.getByRole('button', { name: `Xem báo cáo ${code}` }).click();
  const detail = mp.getByRole('dialog', { name: `Báo cáo ${code}` });
  await expect(detail).toBeVisible();
  await expect(detail.getByText(`Liên kết quảng cáo không liên quan ${stamp}`)).toBeVisible();

  // 3) Đóng báo cáo mà thiếu ghi chú ⇒ bị chặn; có ghi chú ⇒ xong.
  await detail.getByRole('button', { name: 'Đã xử lý' }).click();
  await expect(detail.getByText(/Cần ghi chú khi đóng báo cáo/)).toBeVisible();
  await detail.getByLabel(/Ghi chú/).fill('Đã gỡ liên kết quảng cáo.');
  await detail.getByRole('button', { name: 'Đã xử lý' }).click();
  await expect(mp.getByText(new RegExp(`Báo cáo ${code}: đã xử lý`))).toBeVisible({
    timeout: 15000,
  });

  // 4) Ghi trong DB: trạng thái + hai sự kiện (gửi, đóng).
  const row = await prisma.contentReport.findUnique({ where: { code }, include: { events: true } });
  expect(row.status).toBe('DA_XU_LY');
  expect(row.closedAt).toBeTruthy();
  expect(row.events.map((e) => e.toStatus)).toEqual(['MOI', 'DA_XU_LY']);
  await mod.close();
});

test('đường quản lý báo cáo từ chối người chưa đăng nhập và route công khai không lộ danh sách', async ({
  page,
}) => {
  const con = await page.request.get(`${CONSOLE}/api/content/admin/reports`, {
    failOnStatusCode: false,
  });
  expect([401, 403]).toContain(con.status());
  const pub = await page.request.get(`${MAIN}/api/content/admin/reports`, {
    failOnStatusCode: false,
  });
  expect(pub.status()).toBe(404);
  const get = await page.request.get(`${MAIN}/api/reports`, { failOnStatusCode: false });
  expect(get.status()).toBe(405);
});
