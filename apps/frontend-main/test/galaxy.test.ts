import { readFileSync } from 'fs';
import { join } from 'path';

/*
 * Nền thiên hà (chủ dự án 25/12/2026, ADR-0007) - quét NGUỒN những điều mất đi mà không ai thấy ngay:
 * giảm chuyển động phải đứng yên, tab ẩn phải dừng, phần vẽ không được chui vào gói tải đầu trang, cổng `id.`/`console.`
 * không dùng, và nền luôn nằm dưới nội dung.
 */
const APP = join(__dirname, '..');
const read = (p: string) => readFileSync(join(APP, p), 'utf8');
const css = read('styles/globals.css');
const engine = read('lib/galaxy.ts');
const worker = read('lib/galaxy.worker.ts');
const shell = read('components/SkyBackdrop.tsx');

describe('nền thiên hà', () => {
  it('giảm chuyển động: không vòng lặp, không xoay', () => {
    expect(shell).toMatch(/still: motion\.matches/);
    expect(engine).toMatch(/!opt\.still && on\)/);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.tsu-sky canvas\.tsu-sky-spin \{\s*animation: none !important;/
    );
  });

  it('dừng khi tab ẩn và dọn sạch khi rời trang', () => {
    expect(shell).toMatch(/addEventListener\('visibilitychange', onVisible\)/);
    expect(shell).toMatch(/const runs = \(\) => !document\.hidden && !isLight\(\)/);
    expect(shell).toMatch(/type: 'run', on: runs\(\)/);
    expect(shell).toMatch(/worker\?\.terminate\(\)/);
    expect(engine).toMatch(/cancelAnimationFrame\(raf\)/);
  });

  // Chế độ Sáng dùng nền bàn cờ (caro.test.ts): không dựng luồng vẽ thiên hà.
  it('chế độ Sáng không dùng thiên hà', () => {
    expect(css).toMatch(/\[data-theme='light'\] \.tsu-sky,[^{}]*\{\s*display: none;/);
    expect(css).toMatch(
      /:root:not\(\[data-theme='light'\]\):has\(\.tsu-sky\[data-on\]\) \.tsu-backdrop/
    );
    expect(shell).toMatch(/if \(!isLight\(\)\) boot\(\)/);
  });

  // Vẽ ở luồng chính làm INP điện thoại tầm trung tăng từ 128 lên 248 ms (đo 25/12/2026, ngưỡng 200).
  it('phần vẽ chạy ở luồng riêng, không nằm trong gói của trang', () => {
    expect(shell).toMatch(
      /new Worker\(new URL\('\.\.\/lib\/galaxy\.worker\.ts', import\.meta\.url\)\)/
    );
    expect(shell).not.toMatch(/import (?!type)[^;]*lib\/galaxy/);
    expect(worker).toMatch(/createSky\(/);
    expect(engine.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/\b(window|document)\./);
  });

  it('thiên hà xoay theo nấc, không ép ghép hình 60 lần/giây', () => {
    const m = css.match(/animation: tsu-sky-spin (\d+)s steps\((\d+)\) infinite/);
    expect(Number(m?.[2]) / Number(m?.[1])).toBeLessThanOrEqual(12);
  });

  it('con trỏ: chỉ chuột, chỉ ở vùng trống, tắt khi giảm chuyển động', () => {
    expect(shell).toMatch(/pointerType === 'mouse'[^;]*!e\.target\.closest\(CONTENT\)/);
    expect(shell).toMatch(/if \(raf \|\| motion\.matches\) return;/);
    expect(shell).toMatch(/removeEventListener\('pointermove', onMove\)/);
  });

  it('là trang trí: aria-hidden, dưới nội dung, không bắt chuột', () => {
    expect(shell).toMatch(/className="tsu-sky"[^>]*aria-hidden="true"/);
    const rule = css.slice(css.indexOf('.tsu-sky {'), css.indexOf('}', css.indexOf('.tsu-sky {')));
    expect(rule).toMatch(/z-index: -1/);
    expect(rule).toMatch(/pointer-events: none/);
  });

  // WCAG 2.3.1: không quá 3 lần chớp trong một giây. Vụ nổ sáng dần rồi tắt, vụ kế tiếp cách nhiều giây.
  it('vụ nổ sao không dồn dập', () => {
    const m = engine.match(/nextNova = opt\.full \? rnd\((\d+), \d+\) : rnd\((\d+), \d+\)/);
    expect(Number(m?.[1])).toBeGreaterThanOrEqual(5);
    expect(Number(m?.[2])).toBeGreaterThanOrEqual(5);
  });

  it('chỉ tsumind.com dùng: cổng id. và console. giữ nền tĩnh', () => {
    expect(read('pages/_app.tsx')).toContain("<SkyBackdrop full={router.pathname === '/'} />");
    for (const app of ['id', 'console'])
      expect(read(`../${app}/pages/_app.tsx`)).not.toContain('SkyBackdrop');
  });
});
