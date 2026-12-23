// `/toa-soan-ai` là trang lưu niệm tính năng đã tắt: phải có lối vào từ /gioi-thieu và có trong sitemap.
import { readFileSync } from 'fs';
import { join } from 'path';

const read = (...p: string[]) => readFileSync(join(__dirname, '..', ...p), 'utf8');

test.each([
  ['lối vào ở /gioi-thieu', ['pages', 'gioi-thieu.tsx'], 'href="/toa-soan-ai"'],
  ['sitemap', ['pages', 'sitemap.xml.ts'], "path: '/toa-soan-ai'"],
])('%s', (_ten, path, can) => {
  expect(read(...path)).toContain(can);
});

test('trang nói đúng khoảng thời gian và trạng thái tạm dừng', () => {
  const page = read('pages', 'toa-soan-ai.tsx');
  expect(page).toContain('dateTime="2026-08-18"');
  expect(page).toContain('dateTime="2026-10-29"');
  expect(page).toContain('Đang tạm dừng');
});
