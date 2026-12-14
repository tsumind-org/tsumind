import { readFileSync } from 'fs';
import { join } from 'path';

// PG-13 (UX3-c): trang lỗi có ô tìm thật + liên kết về, không chỉ "thử tìm kiếm" suông.
// Quét NGUỒN: jest của app này không dựng TSX/`@tsumind/ui`; hình dạng thật đo bằng E2E `smoke.spec.js`.
const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

describe('trang lỗi', () => {
  test('404 và _error đều vẽ ErrorHelp', () => {
    for (const f of ['pages/404.tsx', 'pages/_error.tsx']) {
      expect(src(f)).toContain('<ErrorHelp />');
    }
  });

  test('_error vẫn giữ nhánh 503 (UPSTREAM_UNAVAILABLE)', () => {
    expect(src('pages/_error.tsx')).toContain('statusCode === 503');
  });

  test('ô tìm là biểu mẫu GET tới /search với tham số q, có nhãn, và có liên kết về', () => {
    const help = src('components/ErrorHelp.tsx').replace(/\s+/g, ' ');
    expect(help).toMatch(/<form action="\/search" method="get" role="search"/);
    expect(help).toContain('name="q"');
    expect(help).toContain('label="Tìm trên TsuMIND"');
    for (const href of ["'/apps'", "'/blog'", "'/docs'", "'/'"]) {
      expect(help).toContain(href);
    }
  });
});

test('Turnstile không đặt aria-label lên div không vai trò (PG-14)', () => {
  expect(src('components/Turnstile.tsx')).not.toMatch(/<div[^>]*aria-label=/);
});
