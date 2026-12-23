import { readFileSync } from 'fs';
import { join } from 'path';

// Ba lỗi header chủ dự án báo 16/12/2026. Quét nguồn: header dùng chung cho cả ba app.
const UI = join(__dirname, '..', '..', '..', 'packages', 'ui', 'src');
const header = readFileSync(join(UI, 'components', 'SiteHeader.tsx'), 'utf8');
const disclosure = readFileSync(join(UI, 'lib', 'useDisclosure.ts'), 'utf8');

describe('header', () => {
  test('không còn nút "Tải ứng dụng" (trùng đích với "Xem tất cả")', () => {
    expect(header).not.toContain('tsu-header-download');
    expect(header).not.toMatch(/>\s*Tải ứng dụng\s*</);
  });

  test('menu tài khoản: dòng đầu là tên hiển thị, dòng sau là @username', () => {
    expect(header).toContain('{displayName || name}');
    expect(header).toContain('@{name}');
  });

  test('mất focus mà không sang phần tử nào (bấm vào tên trong menu) thì không đóng', () => {
    expect(disclosure).toMatch(
      /if \(next && !e\.currentTarget\.contains\(next\)\) setOpen\(false\)/
    );
  });
});
