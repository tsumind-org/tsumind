import { readFileSync } from 'fs';
import { join } from 'path';

// 14/12/2026: hồ sơ /people/* có từ #614 mà không liên kết nào trỏ tới - chủ dự án báo "không thấy Profile trên
// website". 02/01/2027: trang /team gộp vào /gioi-thieu. Canh lối vào ở chân trang, sitemap và địa chỉ cũ.
const root = join(__dirname, '..', '..', '..');
const src = (f: string) => readFileSync(join(root, f), 'utf8');

describe('lối vào danh sách người đóng góp', () => {
  test('chân trang dẫn tới mục có thật ở trang Giới thiệu', () => {
    expect(src('packages/ui/src/components/SiteFooter.tsx')).toMatch(
      /eco\('Người đóng góp', '\/gioi-thieu#nguoi-dong-gop'\)/
    );
    expect(src('apps/frontend-main/pages/gioi-thieu.tsx')).toContain('id="nguoi-dong-gop"');
  });

  test('địa chỉ /team cũ chuyển hướng', () => {
    expect(src('apps/frontend-main/next.config.js')).toContain(
      "source: '/team', destination: '/gioi-thieu#nguoi-dong-gop'"
    );
  });

  test('sitemap khai /people/*, không khai địa chỉ đã chuyển hướng', () => {
    const s = src('apps/frontend-main/pages/sitemap.xml.ts');
    expect(s).toContain('api.people()');
    expect(s).toContain('`/people/${encodeURIComponent(u.username)}`');
    expect(s).not.toContain("'/team'");
  });
});
