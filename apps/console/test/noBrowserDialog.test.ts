import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

// AD-04 (TDD v2): console không còn `confirm()`/`prompt()`/`alert()` của trình duyệt - mọi xác nhận qua `ConfirmDialog`.
// Hộp của trình duyệt không theo giao diện, chặn cả luồng JavaScript và không mang được ô lý do bắt buộc.
// Quét NGUỒN mọi `.tsx`/`.ts` trong `pages/` + `components/` + `lib/` để hộp cũ không mọc lại ở trang mới.
const ROOT = join(__dirname, '..');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.tsx?$/.test(name) ? [p] : [];
  });
}

const files = ['pages', 'components', 'lib'].flatMap((d) => walk(join(ROOT, d)));

test('có tệp để quét (đường dẫn đúng)', () => {
  expect(files.length).toBeGreaterThan(20);
});

test.each(files.map((f) => [f.slice(ROOT.length + 1), f]))(
  '%s không gọi hộp thoại của trình duyệt',
  (_name, f) => {
    const src = readFileSync(f, 'utf8').replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '');
    expect(/(^|[^.\w])(confirm|prompt|alert)\(|window\.(confirm|prompt|alert)\b/.test(src)).toBe(
      false
    );
  }
);

test('đổi vai trò đi qua hộp xác nhận có lý do bắt buộc (AD-04)', () => {
  const src = readFileSync(join(ROOT, 'components/admin/AccountsAdmin.tsx'), 'utf8');
  expect(src).toContain("kind: 'role'");
  expect(src).toContain('reason: why');
  expect(src).toMatch(
    /needsReason = pending\?\.kind === 'suspend' \|\| pending\?\.kind === 'role'/
  );
});
