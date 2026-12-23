const { test, expect } = require('@playwright/test');
const { loadTopology, publicUrl } = require('../../scripts/topology/load');
const { signIn } = require('./helpers/login');

// Nghiệm thu P2 (docs/de-xuat-bao-mat-cms-cai-bang-lenh.md): AUTHOR viết bằng trình
// soạn Tiptap → gửi duyệt → người kiểm duyệt duyệt ở /review. Trang /blog đã gỡ
// 24/12/2026 nên khẳng định trạng thái bài trong DB, không còn trang công khai để xem.
const MAIN = process.env.E2E_MAIN_URL || publicUrl(loadTopology(), 'main');
const CONSOLE = process.env.E2E_CONSOLE_URL || publicUrl(loadTopology(), 'console');

test('AUTHOR viết → gửi duyệt → duyệt → bài ở trạng thái đã đăng', async ({ browser }) => {
  const stamp = Date.now();
  const title = `Bài E2E CMS ${stamp}`;

  const authorCtx = await browser.newContext({ ignoreHTTPSErrors: true });
  const author = await authorCtx.newPage();
  await signIn(author, MAIN, 'bob');
  await author.goto(`${CONSOLE}/studio/posts/new`, { waitUntil: 'networkidle' });
  await author.fill('#title', title);
  const editor = author.getByRole('textbox', { name: 'Nội dung' });
  await editor.click();
  await author.keyboard.type('Đoạn mở đầu có dấu tiếng Việt.');
  await author.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(author).toHaveURL(/\/studio\/posts\/(?!new)[a-z0-9-]+$/, { timeout: 15000 });
  await expect(author.getByText('Bản nháp', { exact: true })).toBeVisible();
  await author.getByRole('button', { name: 'Gửi duyệt' }).click();
  await expect(author.getByText('Chờ duyệt', { exact: true }).first()).toBeVisible();

  // Chưa duyệt ⇒ chưa đăng.
  const { prisma } = require('@tsumind/db');
  expect((await prisma.post.findFirst({ where: { title } })).published).toBe(false);

  const modCtx = await browser.newContext({ ignoreHTTPSErrors: true });
  const mod = await modCtx.newPage();
  await signIn(mod, MAIN, 'tsumind');
  await mod.goto(`${CONSOLE}/review`, { waitUntil: 'networkidle' });
  const row = mod.locator('tr', { hasText: title });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Duyệt' }).click();
  await expect(mod.getByText(`"${title}": Đã đăng.`)).toBeVisible();

  expect((await prisma.post.findFirst({ where: { title } })).published).toBe(true);

  await authorCtx.close();
  await modCtx.close();
});
