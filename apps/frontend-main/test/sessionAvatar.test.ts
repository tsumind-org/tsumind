/**
 * Phiên KHÔNG mang ảnh hồ sơ của GitHub/Google (15/12/2026): CSP `img-src` của `id.`/`console.` chặn tên miền
 * ngoài ⇒ avatar vỡ ở header. Sửa ở nguồn, không nới CSP của cổng xác thực.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { dropProviderPicture, dropSessionImage } from '../lib/sessionAvatar';

const read = (...p: string[]) => readFileSync(join(__dirname, '..', ...p), 'utf8');
const PIC = 'https://avatars.githubusercontent.com/u/1?v=4';

test('bỏ ảnh, giữ nguyên phần còn lại', () => {
  const token = { sub: 'u1', name: 'a', picture: PIC };
  dropProviderPicture(token);
  expect(token).toEqual({ sub: 'u1', name: 'a' });
  const user = { name: 'a', role: 'MEMBER', image: PIC };
  dropSessionImage(user);
  expect(user).toEqual({ name: 'a', role: 'MEMBER' });
});

test('NextAuth gọi cả hai, và gọi TRƯỚC nhánh đăng nhập lần đầu (nhánh đó return sớm)', () => {
  const src = read('pages', 'api', 'auth', '[...nextauth].ts');
  const jwt = src.slice(src.indexOf('async jwt('), src.indexOf('async session('));
  expect(jwt.indexOf('dropProviderPicture(token)')).toBeGreaterThan(-1);
  expect(jwt.indexOf('dropProviderPicture(token)')).toBeLessThan(jwt.indexOf('if (user)'));
  expect(src.slice(src.indexOf('async session('))).toContain('dropSessionImage(session.user)');
});

test.each(['id', 'console'])('CSP img-src của %s không mở cho mọi https', (app) => {
  const line = read('..', app, 'proxy.ts')
    .split('\n')
    .find((l) => l.includes('`img-src'))!;
  expect(line).toContain("'self'");
  expect(line).not.toMatch(/https:|githubusercontent|googleusercontent/);
});
