import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Hoạ tiết nền toàn site (Phase ECO-b) - quét NGUỒN CSS + trang.
 *
 * 1. Nền là hoạ tiết SẮC NÉT (lưới chấm/lưới kẻ), không còn quầng loang màu (radial-gradient pha --glow/--accent
 *    theo hình elip). `.tsu-quang-sang` là hoạ tiết chữ ký của bộ quy ước - canh riêng ở quangSang.test.ts, không
 *    thuộc phạm vi này.
 * 2. Độ phủ màu thấp: mọi `color-mix(... var(--primary) N% ...)` trong khối nền ≤ 22% ⇒ chữ đè lên giữ tương phản.
 * 3. TĨNH: không animation/transition trong khối nền (prefers-reduced-motion + GPU).
 * 4. Thẻ hiện dần đi qua `RevealCell` (lớp bọc có className cố định) - đặt `reveal` thẳng lên thẻ /apps thì
 *    React ghi đè `class` khi chọn thẻ ⇒ mất `is-in` ⇒ thẻ biến mất ngay dưới con trỏ.
 */

const APP = join(__dirname, '..');
const css = readFileSync(join(APP, 'styles/globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
const block = (sel: string): string => {
  const i = css.indexOf(`${sel} {`);
  expect(i).toBeGreaterThan(-1);
  return css.slice(i, css.indexOf('\n}', i));
};

const PATTERNS = [
  '.tsu-backdrop',
  '.tsu-cta-pattern',
  '.tsu-site-header::before',
  '.tsu-site-foot::before',
];

describe('hoạ tiết nền ECO-b', () => {
  test.each(PATTERNS)('%s: sắc nét, độ phủ thấp, tĩnh', (sel) => {
    const b = block(sel);
    // Quầng loang cũ: radial-gradient theo elip (`NN% NN% at`) pha màu. Lưới chấm là `radial-gradient(circle, ...)`.
    expect(b).not.toMatch(/var\(--glow(-alt)?\)/);
    expect(b).not.toMatch(/radial-gradient\(\s*\d+% \d+% at[^;]*var\(--(accent|primary)\)/);
    for (const m of b.matchAll(/var\(--(?:primary|accent)\)\s+(\d+)%/g)) {
      expect(Number(m[1])).toBeLessThanOrEqual(22);
    }
    expect(b).not.toMatch(/animation|transition/);
  });

  test('nền toàn site là lưới chấm + lưới kẻ, cố định theo khung nhìn', () => {
    const b = block('.tsu-backdrop');
    expect(b).toMatch(/position:\s*fixed/);
    expect(b).toMatch(/radial-gradient\(\s*circle/);
    expect(b).toMatch(/linear-gradient\(\s*to right/);
    expect(b).toMatch(/linear-gradient\(\s*to bottom/);
  });

  test('aurora loang đã gỡ khỏi CSS và trang', () => {
    expect(css).not.toContain('.tsu-aurora');
    expect(readFileSync(join(APP, 'pages/index.tsx'), 'utf8')).not.toContain('tsu-aurora');
  });
});

describe('hiện dần khi cuộn cho thẻ (ECO-b)', () => {
  // className ĐỔI ⇒ React ghi đè `class` ⇒ mất `is-in` ⇒ ô kẹt ở opacity 0 (đo 15/12: bậc thang theo chỉ số
  // làm thẻ TsuContact biến mất sau khi bỏ bộ lọc). Chỉ chấp nhận chuỗi literal hằng số.
  test('RevealCell có className HẰNG SỐ (không biểu thức, không prop)', () => {
    const src = readFileSync(join(APP, 'components/RevealCell.tsx'), 'utf8');
    expect(src).toContain('className="reveal tsu-reveal-cell grid min-w-0"');
    expect(src).not.toMatch(/className=\{/);
  });

  test('bậc thang trễ của ô lưới làm bằng :nth-child, chỉ dưới [data-reveal]', () => {
    expect(css).toMatch(/\[data-reveal='on'\] \.tsu-reveal-cell:nth-child\(3n \+ 2\)/);
    expect(css).toMatch(/\[data-reveal='on'\] \.tsu-reveal-cell:nth-child\(3n\)/);
  });

  test.each(['pages/index.tsx', 'pages/apps.tsx'])(
    '%s: thẻ app bọc RevealCell + gọi useScrollReveal',
    (p) => {
      const src = readFileSync(join(APP, p), 'utf8');
      expect(src).toContain('useScrollReveal()');
      expect(src).toMatch(/<RevealCell[^>]*>\s*<EcoAppCard/);
      // Không đặt `reveal` thẳng lên thẻ có className đổi theo trạng thái.
      expect(src).not.toMatch(/<Eco(App|Game)Card[^>]*className=\{?["'`][^"'`]*\breveal\b/);
    }
  );

  test('hook nhận khối `.reveal` sinh ra sau lần quét đầu (đổi bộ lọc)', () => {
    const hook = readFileSync(join(APP, 'lib/useScrollReveal.ts'), 'utf8');
    expect(hook).toMatch(/new MutationObserver/);
    expect(hook).toMatch(/mo\?\.disconnect\(\)/);
  });
});
