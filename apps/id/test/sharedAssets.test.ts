// Lỗi 10/12/2026: avatar vỡ ở id.tsumind.com/settings/* và console.tsumind.com. `Avatar` của @tsumind/ui trỏ đường TƯƠNG ĐỐI
// `/avatars/...` trên host đang chạy, nhưng `copy-shared-assets.js` của id/console chỉ chép fonts/favicon/brand. Dev và test không
// lộ vì không ai mở ảnh; production: id. 307 sang tsumind.com rồi CSP `img-src 'self'` chặn, console. dính trang đăng nhập Access.
//
// Canh tổng quát: MỌI thư mục của apps/frontend-main/public mà mã @tsumind/ui tham chiếu bằng đường gốc (`/<thư mục>`) phải có đủ
// tệp ở public/ của id VÀ console sau khi chạy script chép - thêm tham chiếu mới mà quên chép là đỏ ở đây, không đợi tới production.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
const MAIN_PUBLIC = path.join(ROOT, 'apps/frontend-main/public');
const UI_SRC = path.join(ROOT, 'packages/ui/src');

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

const uiSource = walk(UI_SRC)
  .filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes(`${path.sep}test${path.sep}`))
  .map((f) => fs.readFileSync(f, 'utf8'))
  .join('\n');

const referencedDirs = fs
  .readdirSync(MAIN_PUBLIC, { withFileTypes: true })
  // `.well-known/*` do route/rewrite phục vụ (JWKS, bản kê), không phải tệp tĩnh chép sang app khác.
  .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
  .map((e) => e.name)
  .filter((d) => new RegExp(`['"\`(]/${d}[/$]`).test(uiSource));

describe('tài nguyên tĩnh dùng chung của @tsumind/ui có ở mọi app', () => {
  test('mã @tsumind/ui tham chiếu ít nhất avatars (bộ canh không rỗng)', () => {
    expect(referencedDirs).toContain('avatars');
  });

  test.each(['id', 'console'])(
    '%s: script chép đủ mọi tệp của các thư mục được tham chiếu',
    (app) => {
      const appDir = path.join(ROOT, 'apps', app);
      execFileSync(process.execPath, [path.join(appDir, 'scripts/copy-shared-assets.js')], {
        stdio: 'pipe',
      });
      for (const d of referencedDirs) {
        const want = walk(path.join(MAIN_PUBLIC, d)).map((f) => path.relative(MAIN_PUBLIC, f));
        const missing = want.filter((f) => !fs.existsSync(path.join(appDir, 'public', f)));
        expect({ app, dir: d, missing }).toEqual({ app, dir: d, missing: [] });
      }
      // Host nào phát phông thì phát luôn giấy phép OFL cạnh nó (LO-0063) - script từng chỉ lọc `.woff2`.
      const ofl = fs.readdirSync(path.join(MAIN_PUBLIC, 'fonts')).filter((f) => /^OFL-/.test(f));
      expect(ofl.length).toBeGreaterThan(0);
      expect(fs.readdirSync(path.join(appDir, 'public/fonts'))).toEqual(
        expect.arrayContaining(ofl)
      );
    }
  );
});
