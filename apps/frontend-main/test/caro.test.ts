import { readFileSync } from 'fs';
import { join } from 'path';
import { createMatch, freeCells, type Cell } from '../lib/caro';

/*
 * Nền bàn cờ ca rô của chế độ Sáng (chủ dự án 31/12/2026): ván cờ phải hợp lệ, quân không đè logo hay chữ, và nền phải
 * đứng yên khi người dùng cần.
 */
const APP = join(__dirname, '..');
const read = (p: string) => readFileSync(join(APP, p), 'utf8');
const css = read('styles/globals.css');
const shell = read('components/CaroBackdrop.tsx');

const board = (cols: number, rows: number): Cell[] =>
  freeCells([{ left: 0, top: 0, right: cols * 10, bottom: rows * 10 }], [], 10);
/** Dãy ngẫu nhiên lặp lại được, để ván hỏng thì tái hiện được. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const id = (p: Cell) => `${p.c},${p.r}`;

describe('ván cờ', () => {
  it.each([3, 5])('thắng %i quân: đi xen kẽ, không trùng ô, hàng thắng thẳng và liền', (goal) => {
    const free = board(8, 7);
    const open = new Set(free.map(id));
    for (let seed = 1; seed <= 200; seed += 1) {
      const m = createMatch(free, goal, seed % 2 ? 'x' : 'o', seeded(seed));
      if (!m) throw new Error('phải dựng được ván');
      expect(m.moves).toHaveLength(goal * 2 - 1);
      expect(new Set(m.moves.map(id)).size).toBe(m.moves.length);
      expect(m.moves.every((p) => open.has(id(p)))).toBe(true);
      m.moves.forEach((p, i) => {
        if (i) expect(p.side).not.toBe(m.moves[i - 1]?.side);
      });
      const [a, b] = m.line;
      const dc = (b.c - a.c) / (goal - 1);
      const dr = (b.r - a.r) / (goal - 1);
      const won = new Set(m.moves.filter((p) => p.side === m.moves[0]?.side).map(id));
      for (let i = 0; i < goal; i += 1)
        expect(won.has(id({ c: a.c + dc * i, r: a.r + dr * i }))).toBe(true);
      expect(Math.max(Math.abs(dc), Math.abs(dr))).toBe(1);
    }
  });

  it('không đủ chỗ thì không có ván', () => {
    expect(createMatch(board(2, 2), 3, 'x')).toBeUndefined();
    expect(createMatch([], 3, 'x')).toBeUndefined();
    expect(createMatch(board(3, 1), 3, 'x')).toBeUndefined();
  });

  it('bỏ ô chạm logo hay chữ, và ô thò ra ngoài vùng', () => {
    const free = freeCells(
      [{ left: 0, top: 5, right: 48, bottom: 40 }],
      [{ left: 15, top: 15, right: 25, bottom: 25 }],
      10
    ).map(id);
    expect(free).not.toContain('0,0');
    expect(free).not.toContain('4,1');
    for (const c of ['1,1', '2,1', '1,2', '2,2']) expect(free).not.toContain(c);
    expect(free).toContain('0,1');
    expect(free).toContain('3,3');
  });
});

describe('nền bàn cờ chế độ Sáng', () => {
  it('chỉ hiện ở chế độ Sáng; quầng cong đỉnh hero không vẽ ở chế độ này', () => {
    expect(css).toMatch(
      /\[data-theme='light'\] \.tsu-quang-sang,\s*:root:not\(\[data-theme='light'\]\) \.tsu-caro \{\s*display: none;/
    );
  });

  it('giảm chuyển động thì vài quân đứng yên; tab ẩn, chế độ Tối, đã cuộn thì dừng', () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.tsu-caro,\s*\.tsu-caro \.piece,\s*\.tsu-caro path \{\s*animation: none;\s*transition: none;/
    );
    expect(shell).toMatch(/if \(motion\.matches\) \{[^}]*place\(i\);\s*return;/);
    expect(shell).toMatch(/isLight\(\) && !document\.hidden && !isAway\(\)/);
    expect(shell).toMatch(/if \(!runs\(\)\) return;/);
  });

  // Chủ dự án chê nền vải chói: không để mảng sáng, chớp tắt hay vòng lặp vô hạn quay lại.
  it('quân cờ lấy màu từ token, không chớp tắt', () => {
    const i = css.indexOf('\n.tsu-caro {');
    const rules = css.slice(i, css.indexOf('/* Khối kêu gọi cuối trang chủ', i));
    expect(rules).not.toMatch(/infinite|#[0-9a-f]{3,8}\b|white/i);
    expect(rules).toMatch(/\.x \{\s*--piece: var\(--primary\)/);
    expect(rules).toMatch(/\.o \{\s*--piece: var\(--game-o\)/);
    // Thắng rồi thì gỡ dấu ở ván sau, không thì quân mới sinh ra đã nhún hoặc mờ.
    expect(shell).toMatch(/setAttribute\('data-won'/);
    expect(shell).toMatch(/removeAttribute\('data-won'\)/);
    expect(rules).toMatch(/z-index: -1/);
    expect(rules).toMatch(/pointer-events: none/);
    expect(shell).toMatch(/className="tsu-caro"[^>]*aria-hidden="true"/);
  });
});
