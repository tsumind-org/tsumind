import { readFileSync } from 'fs';
import { join } from 'path';
import {
  collapse,
  flight,
  HOLD,
  holdDone,
  idleAfter,
  nextDocked,
  shouldHold,
  thresholds,
  wordTarget,
} from '../lib/introDock';

// Khối giới thiệu trang chủ: logo tự thu vào header khi cuộn, tự phóng ra khi về đầu trang (16/12/2026).

describe('introDock', () => {
  test('khối co đúng tới quãng đã cuộn; đã qua hết khối thì co hết và bù vị trí cuộn', () => {
    expect(collapse(100, 560, 16, 64)).toEqual({ height: 116, shift: 0 });
    expect(collapse(600, 560, 16, 64)).toEqual({ height: 560, shift: 0 });
    expect(collapse(2000, 560, 16, 64)).toEqual({ height: 16, shift: 544 });
  });

  test('phép bay đưa đúng khung đầu về khung đích', () => {
    const from = { x: 500, y: 200, w: 240, h: 240 };
    const to = { x: 40, y: 6, w: 52, h: 52 };
    const f = flight(from, to);
    expect(from.x + f.tx).toBe(to.x);
    expect(from.y + f.ty).toBe(to.y);
    expect(from.w * f.scale).toBeCloseTo(to.w);
    expect(flight({ ...from, w: 0 }, to).scale).toBe(1);
  });

  test('chữ TSUMIND nằm gọn trong emblem header', () => {
    const logo = { x: 40, y: 6, w: 52, h: 52 };
    const t = wordTarget(logo, 475 / 101);
    expect(t.x).toBeGreaterThan(logo.x);
    expect(t.x + t.w).toBeLessThan(logo.x + logo.w);
    expect(t.y + t.h).toBeLessThan(logo.y + logo.h);
  });

  test('ngưỡng có trễ, trong khoảng 24-64px (một nấc lăn chuột luôn đủ thu logo)', () => {
    for (const gap of [-50, 0, 40, 122, 160, 900]) {
      const at = thresholds(gap);
      expect(at.dock).toBeGreaterThanOrEqual(24);
      expect(at.dock).toBeLessThanOrEqual(64);
      expect(at.undock).toBeLessThan(at.dock);
    }
    expect(thresholds(160).dock).toBeLessThan(160);
  });

  test('cuộn rung giữa hai ngưỡng không bật tắt logo', () => {
    const at = { dock: 64, undock: 32 };
    let docked = false;
    const states = [0, 40, 63, 65, 50, 40, 60, 33, 31, 40, 0].map(
      (y) => (docked = nextDocked(docked, y, at))
    );
    expect(states).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});

describe('giữ trang một lần để lưới sản phẩm không trôi theo cú lăn dài (17/12/2026)', () => {
  test('chỉ giữ khi đang lăn/vuốt, và chỉ một lần', () => {
    expect(shouldHold(false, 20)).toBe(true);
    expect(shouldHold(true, 20)).toBe(false);
    expect(shouldHold(false, Infinity)).toBe(false); // bấm neo, phím End, khôi phục vị trí cuộn
  });

  test('thả khi đã dừng tay; còn lăn thì giữ tới trần rồi thả', () => {
    expect(holdDone(HOLD.min - 1, HOLD.quiet)).toBe(false);
    expect(holdDone(HOLD.min, HOLD.quiet)).toBe(true);
    expect(holdDone(HOLD.max - 1, 0)).toBe(false);
    expect(holdDone(HOLD.max, 0)).toBe(true);
    expect(HOLD.max).toBeLessThanOrEqual(2000);
  });

  test('máy khựng không bị tính là đã dừng tay', () => {
    expect(idleAfter(0, 500, false)).toBeLessThan(HOLD.quiet);
    expect(idleAfter(280, 40, true)).toBe(0);
  });
});

describe('không quay lại cách gây giật (JavaScript bù vị trí theo thanh cuộn)', () => {
  const src = readFileSync(join(__dirname, '../components/HomeIntro.tsx'), 'utf8');
  const css = readFileSync(join(__dirname, '../styles/globals.css'), 'utf8');

  test('trình nghe cuộn không đặt transform, không đo bố cục; không nghe resize', () => {
    const body = src.slice(src.indexOf('const onScroll'), src.indexOf('const measure'));
    expect(body).toContain('nextDocked(');
    expect(body).not.toMatch(/boxOf|getBoundingClientRect|\.style|requestAnimationFrame/);
    expect(src).not.toMatch(/addEventListener\('resize'/);
  });

  test('mảnh ghim bằng position: fixed; chuyến bay chỉ động transform và opacity', () => {
    expect(css).toMatch(/\.tsu-intro-stage\[data-live\] \{\s*position: fixed;/);
    const re = /\.tsu-intro-stage\[data-flying\][^{]*\.tsu-intro-piece \{([^}]*)\}/g;
    const blocks: string[] = [];
    for (let m = re.exec(css); m; m = re.exec(css)) blocks.push(m[1]!);
    expect(blocks).toHaveLength(2);
    for (const block of blocks) {
      const props: string[] = [];
      // Tên thuộc tính đứng đầu mỗi dòng của danh sách transition (`linear 320ms` là độ trễ, không phải thuộc tính).
      const pr = /^\s*([a-z-]+) \d+ms/gm;
      for (let m = pr.exec(block); m; m = pr.exec(block)) props.push(m[1]!);
      expect(props).toEqual(['transform', 'opacity']);
    }
  });
});
