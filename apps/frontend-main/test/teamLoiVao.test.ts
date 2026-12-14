import { readFileSync } from 'fs';
import { join } from 'path';

// 14/12/2026: /team (+ /people/*) có từ #614 mà không liên kết nào trỏ tới - chủ dự án báo
// "không thấy Profile trên website". Canh lối vào ở chân trang và sitemap.
const root = join(__dirname, '..', '..', '..');
const src = (f: string) => readFileSync(join(root, f), 'utf8');

describe('lối vào /team', () => {
  test('chân trang dùng chung có liên kết /team', () => {
    expect(src('packages/ui/src/components/SiteFooter.tsx')).toMatch(
      /eco\('Người đóng góp', '\/team'\)/
    );
  });

  test('sitemap khai /team + /people/* CHỈ khi có hồ sơ công khai (khớp noindex của /team)', () => {
    const s = src('apps/frontend-main/pages/sitemap.xml.ts');
    expect(s).toContain('api.people()');
    expect(s).toMatch(/people\.length\s*\?\s*\[\s*urlTag\(\{ path: '\/team'/);
    expect(s).toContain('`/people/${encodeURIComponent(u.username)}`');
  });
});
