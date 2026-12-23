import { readFileSync } from 'fs';
import { join } from 'path';

// Quét NGUỒN cho các điều kiện giữ tốc độ (ECO-f). Cổng đo thật là e2e/tests/toc-do.spec.js; test này chỉ rõ chỗ hỏng.
const ROOT = join(__dirname, '..', '..', '..');
const read = (...p: string[]) => readFileSync(join(ROOT, ...p), 'utf8');
const css = read('apps', 'frontend-main', 'styles', 'globals.css');

describe('tốc độ phản hồi và LCP', () => {
  test('đổi Sáng/Tối tắt transition: thuộc tính ở ThemeToggle khớp luật ở globals.css', () => {
    const toggle = read('packages', 'ui', 'src', 'components', 'ThemeToggle.tsx');
    const attr = toggle.match(/const SWITCHING = '([^']+)'/)?.[1];
    expect(attr).toBeTruthy();
    const start = css.indexOf(`html[${attr}] *,`);
    expect(start).toBeGreaterThan(-1);
    expect(css.slice(start, css.indexOf('}', start))).toContain('transition: none !important');
    // Đặt TRƯỚC khi đổi bảng màu, nếu không transition đã kịp bắt đầu.
    expect(toggle.indexOf('setAttribute(SWITCHING')).toBeLessThan(
      toggle.indexOf("setAttribute('data-theme', mode)")
    );
    expect(toggle).toContain('removeAttribute(SWITCHING)');
  });

  test('thẻ ngoài màn hình được bỏ qua khi vẽ, có chiều cao ước lượng và chừa mép cho viền focus', () => {
    const start = css.indexOf('.tsu-reveal-cell,\n.tsu-sc {');
    expect(start).toBeGreaterThan(-1);
    const rule = css.slice(start, css.indexOf('}', start));
    expect(rule).toContain('content-visibility: auto');
    expect(rule).toMatch(/contain-intrinsic-block-size: auto \d+px/);
    expect(rule).toMatch(/overflow-clip-margin: \d+px/);
  });

  test('trang chủ: chỉ con cú ở khối giới thiệu (LCP) được ưu tiên tải', () => {
    const intro = read('apps', 'frontend-main', 'components', 'HomeIntro.tsx');
    expect(intro).toMatch(/<Logo variant="mark"[^>]* priority/);
    expect(intro.match(/ priority\b/g)).toHaveLength(1);
    // Biểu tượng sản phẩm phải ghi RÕ ưu tiên thấp: bỏ trống thì React tự preload ưu tiên cao cho ảnh `eager` đầu trang.
    const icon = read('apps', 'frontend-main', 'components', 'EcoIcon.tsx');
    expect(icon.match(/fetchPriority: '\w+'/g)).toEqual(["fetchPriority: 'low'"]);
    expect(icon).not.toMatch(/fetchPriority=/);
  });
});
