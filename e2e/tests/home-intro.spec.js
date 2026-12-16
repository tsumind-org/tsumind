const { test, expect } = require('@playwright/test');

// Khối giới thiệu trang chủ (components/HomeIntro.tsx): cuộn xuống logo tự thu vào header, về đầu trang tự phóng ra.
// Chạy trong trình duyệt thật vì thứ cần canh là bố cục + transition, jest không thấy được.

const state = (page) =>
  page.evaluate(() => {
    const stage = document.querySelector('.tsu-intro-stage');
    const owl = document.querySelector('.tsu-intro-piece').getBoundingClientRect();
    const logo = document.querySelector('.tsu-header-logo');
    const img = logo.querySelector('img').getBoundingClientRect();
    return {
      stage: getComputedStyle(stage).visibility,
      flying: stage.hasAttribute('data-flying'),
      owl: { x: owl.x, y: owl.y, w: owl.width },
      header: { x: img.x, y: img.y, w: img.width, opacity: Number(getComputedStyle(logo).opacity) },
    };
  });

const scrollTo = (page, top) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

for (const width of [390, 1280]) {
  test(`logo trang chủ ${width}px: cuộn xuống thu vào header, về đầu trang phóng ra giữa`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-tsu-intro', 'top');
    const top = await state(page);
    expect(top.owl.w).toBeGreaterThan(200);
    expect(Math.abs(top.owl.x + top.owl.w / 2 - width / 2)).toBeLessThan(10);
    expect(top.header.opacity).toBe(0);

    // Chưa qua ngưỡng: logo ghim tại chỗ, thanh cuộn không kéo nó đi (gốc của lỗi giật cũ).
    await scrollTo(page, 12);
    await page.waitForTimeout(100);
    expect((await state(page)).owl).toEqual(top.owl);

    // Sự kiện cuộn tới ở khung hình sau: chờ cờ đổi trước, rồi chờ chuyến bay xong (không thì đọc trạng thái cũ).
    await scrollTo(page, 400);
    await expect(page.locator('html')).toHaveAttribute('data-tsu-intro', 'docked');
    await expect.poll(async () => (await state(page)).flying).toBe(false);
    const docked = await state(page);
    expect(docked.stage).toBe('hidden');
    expect(docked.header.opacity).toBe(1);
    for (const k of ['x', 'y', 'w'])
      expect(Math.abs(docked.owl[k] - docked.header[k])).toBeLessThan(1.5);

    await scrollTo(page, 0);
    await expect(page.locator('html')).toHaveAttribute('data-tsu-intro', 'top');
    await expect.poll(async () => (await state(page)).flying).toBe(false);
    const back = await state(page);
    expect(back.owl).toEqual(top.owl);
    expect(back.stage).toBe('visible');
    expect(back.header.opacity).toBe(0);
  });
}

test('giảm chuyển động: khối đứng yên trong trang, logo header luôn hiện', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.tsu-header-logo')).toHaveCSS('opacity', '1');
  await expect(page.locator('.tsu-intro-stage')).toHaveCSS('position', 'absolute');
});
