import { readFileSync } from 'fs';
import { join } from 'path';
import { SHADE_MAX } from '../lib/silk';

/*
 * Nền vải cuộn sóng của chế độ Sáng (chủ dự án 31/12/2026) - canh những điều hỏng mà không ai thấy ngay: chữ mất tương
 * phản ở đáy nếp gấp, giảm chuyển động vẫn chạy, tab ẩn vẫn tốn pin, phần vẽ chui vào gói tải đầu trang.
 */
const APP = join(__dirname, '..');
const read = (p: string) => readFileSync(join(APP, p), 'utf8');
const css = read('styles/globals.css');
const engine = read('lib/silk.ts');
const shell = read('components/SilkBackdrop.tsx');
const tokens = read('../../packages/ui/src/tokens.css');

const lightBlock = tokens.slice(tokens.search(/\[data-theme=['"]light['"]\]/));
type Rgb = [number, number, number];
const token = (name: string): Rgb => {
  const m = lightBlock.match(new RegExp(`--${name}: #([0-9a-f]{6})`, 'i'));
  if (!m) throw new Error(`thiếu --${name} ở chế độ Sáng`);
  const n = parseInt(m[1] ?? '', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const linear = (v: number) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};
const luminance = ([r, g, b]: Rgb) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

describe('nền vải chế độ Sáng', () => {
  it.each(['text-primary', 'text-secondary', 'text-muted', 'text-link'])(
    '--%s đạt 4.5:1 ở đáy nếp gấp đậm nhất',
    (name) => {
      const tint = token('primary');
      const bg = token('bg-base');
      const under = (i: 0 | 1 | 2) => bg[i] * (1 - SHADE_MAX) + tint[i] * SHADE_MAX;
      const worst: Rgb = [under(0), under(1), under(2)];
      const ratio = (luminance(worst) + 0.05) / (luminance(token(name)) + 0.05);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  );

  it('chỉ hiện ở chế độ Sáng; quầng cong đỉnh hero không vẽ ở chế độ này', () => {
    expect(css).toMatch(
      /\[data-theme='light'\] \.tsu-quang-sang,\s*:root:not\(\[data-theme='light'\]\) \.tsu-silk \{\s*display: none;/
    );
    expect(shell).toMatch(/if \(worker \|\| !isLight\(\)/);
  });

  it('giảm chuyển động thì đứng yên, tab ẩn thì dừng, rời trang thì dọn', () => {
    expect(shell).toMatch(/still: motion\.matches/);
    expect(engine).toMatch(/if \(on && !opt\.still\) raf = requestAnimationFrame/);
    expect(shell).toMatch(/type: 'run', on: isLight\(\) && !document\.hidden/);
    expect(shell).toMatch(/worker\?\.terminate\(\)/);
  });

  it('vẽ ở luồng riêng, không nằm trong gói của trang', () => {
    expect(shell).toMatch(
      /new Worker\(new URL\('\.\.\/lib\/silk\.worker\.ts', import\.meta\.url\)\)/
    );
    expect(shell).not.toMatch(/import (?!type)[^;]*lib\/silk/);
    expect(engine).not.toMatch(/\b(window|document)\.\w/);
  });

  it('là trang trí: aria-hidden, dưới nội dung, không bắt chuột', () => {
    expect(shell).toMatch(/className="tsu-silk"[^>]*aria-hidden="true"/);
    const i = css.indexOf('\n.tsu-silk {');
    const rule = css.slice(i, css.indexOf('}', i));
    expect(rule).toMatch(/z-index: -1/);
    expect(rule).toMatch(/pointer-events: none/);
  });
});
