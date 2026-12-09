const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');

// UX3-a 5.2b (TDD v2 UI-03, UI-04, UI-06, UI-09, PF-05): không trang công khai nào cuộn ngang ở 390 px (và 1024 px -
// khổ đã đo ra 24 px tràn ở `/` trước bản sửa `HomeShowcase`); bảng lệnh Ctrl/⌘+K, `/`; Drawer di động bẫy focus;
// `/search` dùng combobox chung (option không chứa liên kết lồng, listbox có tên). axe 0 critical/serious ở CẢ HAI chế độ
// trên trạng thái MỞ của bảng lệnh và Drawer - lớp phủ chỉ tồn tại khi mở nên quét trang tĩnh không bao giờ thấy nó.
const MAIN = process.env.E2E_MAIN_URL || publicUrl(loadTopology(), 'main');
const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const PUBLIC_ROUTES = ['/', '/apps', '/blog', '/docs', '/search', '/blog/welcome-to-tsudev'];

const useTheme = (ctx, theme) =>
  ctx.addInitScript((t) => {
    try {
      localStorage.setItem('tsudev-theme', t);
    } catch {
      /* chế độ cấm lưu trữ */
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

// Kết quả tìm kiếm CỐ ĐỊNH theo đúng hợp đồng `GET /api/search` (content-service `/api/posts/search`): test kiểm giao
// diện combobox, không phụ thuộc bài seed nào đang công bố + đã có cột chuẩn hoá (DB dev bị test khác đổi trạng thái).
// Đồng thời khẳng định bảng lệnh gửi đúng `q` đã cắt khoảng trắng.
const HIT = {
  id: 1,
  kind: 'post',
  slug: 'welcome-to-tsudev',
  title: 'Chào mừng đến với TsuMIND',
  excerpt: 'Bài giới thiệu.',
  tags: [],
  author: { displayName: 'TsuMIND' },
  publishedAt: '2026-12-01T00:00:00.000Z',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};
const mockSearch = (page, seen = []) =>
  page.route('**/api/search?**', (route) => {
    const q = new URL(route.request().url()).searchParams.get('q') || '';
    seen.push(q);
    const hit = /chao/i.test(q);
    return route.fulfill({
      json: {
        data: hit ? [HIT] : [],
        meta: { total: hit ? 1 : 0, page: 1, page_size: 10, total_pages: 1, query_normalized: q },
        facets: {
          tag: [],
          category: [],
          type: [
            { slug: 'post', count: hit ? 1 : 0 },
            { slug: 'doc', count: 0 },
          ],
        },
      },
    });
  });

const overflowX = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const width of [390, 1024]) {
  test(`không trang công khai nào cuộn ngang ở ${width}px`, async ({ browser }) => {
    test.setTimeout(120 * 1000);
    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      // Khung THẤP: thẻ lệch phải của `HomeShowcase` phải nằm DƯỚI mép màn hình, còn ở trạng thái trước-hiện-dần
      // (dịch +40px). Khung 900 px thì thẻ đó đôi khi đã hiện ⇒ hết dịch ⇒ test xanh cả khi lỗi còn (đo 09/12/2026:
      // bỏ bản sửa, khung 900 cho 1024/1035 tuỳ lần; khung 480 cho 1043-1047 cả 3/3 lần).
      viewport: { width, height: 480 },
    });
    const page = await ctx.newPage();
    for (const path of PUBLIC_ROUTES) {
      await page.goto(`${MAIN}${path}`, { waitUntil: 'networkidle' });
      expect(await overflowX(page), `${path} cuộn ngang ở ${width}px`).toBeLessThanOrEqual(0);
    }
    await ctx.close();
  });
}

for (const theme of ['dark', 'light']) {
  test(`bảng lệnh Ctrl+K (${theme}): mở, lọc app không dấu, tìm bài, Esc trả focus, axe sạch`, async ({
    browser,
  }) => {
    test.setTimeout(120 * 1000);
    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1280, height: 900 },
    });
    await useTheme(ctx, theme);
    const page = await ctx.newPage();
    const seen = [];
    await mockSearch(page, seen);
    await page.goto(`${MAIN}/`, { waitUntil: 'networkidle' });

    // Mở bằng nút "Tìm…" ⇒ Esc trả focus về đúng nút.
    const trigger = page.getByRole('banner').getByRole('link', { name: /Tìm…/ });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Bảng lệnh' });
    await expect(dialog).toBeVisible();
    const box = dialog.getByRole('combobox');
    await expect(box).toBeFocused();
    expect(await axeSerious(page), `bảng lệnh mở (${theme})`).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // Ctrl+K từ bất kỳ đâu; gõ không dấu vẫn lọc được app có dấu/hoa thường.
    await page.locator('body').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await box.fill('tsufiles');
    const listbox = dialog.getByRole('listbox', { name: 'Kết quả bảng lệnh' });
    await expect(listbox.getByRole('option', { name: /TsuFiles/ })).toBeVisible();
    // Bài viết từ /api/search (dữ liệu seed) - gõ không dấu.
    await box.fill('chao mung');
    await expect(listbox.getByRole('option', { name: /Chào mừng đến với TsuMIND/ })).toBeVisible();
    expect(seen).toContain('chao mung');
    // Option KHÔNG chứa liên kết lồng (F-P1-07); combobox trỏ đúng listbox + mục chọn sẵn.
    await expect(listbox.locator('[role="option"] a')).toHaveCount(0);
    await expect(box).toHaveAttribute('aria-controls', 'tsu-cmdk-list');
    await expect(box).toHaveAttribute('aria-activedescendant', /tsu-cmdk-list-\d+/);
    // Enter mở mục đang chọn.
    await listbox.getByRole('option', { name: /Chào mừng đến với TsuMIND/ }).hover();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/blog\/welcome-to-tsudev$/);
    await ctx.close();
  });
}

test('phím / mở bảng lệnh, nhưng KHÔNG khi đang gõ trong ô nhập', async ({ page }) => {
  await page.goto(`${MAIN}/search`, { waitUntil: 'networkidle' });
  const search = page.getByRole('combobox', { name: 'Tìm kiếm bài viết và tài liệu' });
  await expect(search).toBeFocused();
  await page.keyboard.type('a/b');
  await expect(search).toHaveValue('a/b');
  await expect(page.getByRole('dialog', { name: 'Bảng lệnh' })).toHaveCount(0);
  await search.blur();
  await page.keyboard.press('/');
  await expect(page.getByRole('dialog', { name: 'Bảng lệnh' })).toBeVisible();
});

test('/search: combobox chung - listbox có tên, aria-controls đúng id, option không chứa liên kết', async ({
  page,
}) => {
  await mockSearch(page);
  await page.goto(`${MAIN}/search`, { waitUntil: 'networkidle' });
  const search = page.getByRole('combobox', { name: 'Tìm kiếm bài viết và tài liệu' });
  await search.fill('chao mung');
  const listbox = page.getByRole('listbox', { name: 'Kết quả tìm kiếm' });
  await expect(listbox.getByRole('option').first()).toBeVisible();
  await expect(search).toHaveAttribute('aria-controls', (await listbox.getAttribute('id')) || 'x');
  await expect(listbox.locator('[role="option"] a')).toHaveCount(0);
  await search.press('ArrowDown');
  await expect(search).toHaveAttribute('aria-activedescendant', 'search-results-0');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/(blog|docs)\/[^/?]+$/);
});

for (const theme of ['dark', 'light']) {
  test(`Drawer di động 390px (${theme}): aria-expanded, bẫy focus, Esc trả focus, axe sạch`, async ({
    browser,
  }) => {
    test.setTimeout(120 * 1000);
    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 390, height: 844 },
    });
    await useTheme(ctx, theme);
    const page = await ctx.newPage();
    await page.goto(`${MAIN}/`, { waitUntil: 'networkidle' });
    const btn = page.getByRole('button', { name: 'Menu' });
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toHaveAttribute('aria-controls', 'tsu-mobile-nav');
    await btn.click();
    const drawer = page.getByRole('dialog', { name: 'Menu' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('navigation', { name: 'Chính - di động' })).toBeVisible();
    // Accordion Hệ sinh thái mở được và có app.
    await drawer.getByText('Hệ sinh thái', { exact: true }).click();
    await expect(drawer.getByRole('link', { name: 'Xem mọi ứng dụng →' })).toBeVisible();
    expect(await axeSerious(page), `Drawer mở (${theme})`).toEqual([]);
    // Tab xoay vòng TRONG ngăn kéo - 60 lần là quá số mục, nếu bẫy hỏng thì focus đã ra trang phía sau.
    for (let i = 0; i < 60; i += 1) {
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(() => !!document.activeElement?.closest('#tsu-mobile-nav')),
        `Tab lần ${i + 1} vẫn trong Drawer`
      ).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(btn).toBeFocused();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    // Nút tìm di động mở bảng lệnh toàn màn hình.
    await page.getByRole('banner').getByRole('link', { name: 'Tìm kiếm' }).click();
    await expect(page.getByRole('dialog', { name: 'Bảng lệnh' })).toBeVisible();
    expect(await overflowX(page)).toBeLessThanOrEqual(0);
    await ctx.close();
  });
}
