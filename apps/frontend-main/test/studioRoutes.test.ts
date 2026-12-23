import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Khu soạn bài (/studio, trước là /author) gỡ cùng Blog và Tài liệu.
 * Quét NGUỒN - chuyển hướng của next.config.js chỉ chạy được khi dựng thật.
 */
const root = join(__dirname, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return d.name === 'node_modules' || d.name.startsWith('.') ? [] : files(p);
    return /\.(tsx?|js)$/.test(p) ? [p] : [];
  });
}

describe('khu soạn bài đã gỡ (24/12/2026)', () => {
  test('/studio* và /author* về trang chính của trạm điều hành', () => {
    const cfg = read('next.config.js');
    for (const src of ['/:khu(studio|author)', '/:khu(studio|author)/:path*'])
      expect(cfg).toContain(
        `{ source: '${src}', destination: \`\${CONSOLE_URL}/\`, permanent: false }`
      );
  });

  test('không còn trang soạn bài ở cả hai app', () => {
    for (const gone of ['pages/author.tsx', 'pages/author', 'pages/studio', 'pages/admin'])
      expect(existsSync(join(root, gone))).toBe(false);
    for (const gone of ['pages/studio', 'pages/review.tsx', 'pages/content.tsx'])
      expect(existsSync(join(root, '..', 'console', gone))).toBe(false);
  });

  test('không còn liên kết tới /author, /studio (ngoài bảng chuyển hướng và đường API)', () => {
    const dirs = [join(root, 'pages'), join(root, 'components'), join(root, 'lib')];
    dirs.push(join(root, '..', '..', 'packages', 'ui', 'src'));
    for (const d of ['pages', 'components', 'lib']) dirs.push(join(root, '..', 'console', d));
    const sai: string[] = [];
    for (const f of dirs.flatMap(files)) {
      // Bỏ chú thích: lịch sử đổi tên được phép nhắc tới đường cũ.
      const src = readFileSync(f, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '');
      // href="/author", `/author/posts/...`, '/author' - bỏ qua /api/author và content/author.
      if (/(?<![\w/])['"`](?:https?:|\$\{CONSOLE_URL\})?\/(?:author|studio)(?:[/'"`?])/.test(src))
        sai.push(relative(root, f));
    }
    expect(sai).toEqual([]);
  });
});
