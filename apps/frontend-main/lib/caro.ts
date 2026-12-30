/**
 * Ván cờ ca rô của nền chế độ Sáng (chủ dự án 31/12/2026). Tệp này chỉ dựng NƯỚC CỜ, không chạm DOM; phần vẽ ở
 * `components/CaroBackdrop.tsx`.
 *
 * Không phải máy chơi cờ: chọn trước một hàng thắng nằm trọn trong các ô trống, rồi xếp lượt đi xen kẽ sao cho bên
 * thắng nối dần hàng của mình còn bên kia đánh sát vào đó.
 */
export type Cell = { c: number; r: number };
export type Move = Cell & { side: 'x' | 'o' };
export type Match = { moves: Move[]; line: [Cell, Cell] };
export type Box = { left: number; top: number; right: number; bottom: number };

const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
] as const;

const key = (p: Cell) => `${p.c},${p.r}`;

/** Các ô nằm trọn trong một vùng và không chạm khối nào ở `busy` (logo, chữ). */
export function freeCells(areas: Box[], busy: Box[], cell: number): Cell[] {
  const out = new Map<string, Cell>();
  for (const a of areas) {
    for (let r = Math.ceil(a.top / cell); (r + 1) * cell <= a.bottom; r += 1) {
      for (let c = Math.ceil(a.left / cell); (c + 1) * cell <= a.right; c += 1) {
        const hit = busy.some(
          (b) =>
            c * cell < b.right &&
            (c + 1) * cell > b.left &&
            r * cell < b.bottom &&
            (r + 1) * cell > b.top
        );
        if (!hit) out.set(`${c},${r}`, { c, r });
      }
    }
  }
  return [...out.values()];
}

/** Dựng một ván có đúng `goal` quân thẳng hàng. Không đủ chỗ thì trả `undefined`: nền chỉ còn bàn cờ trống. */
export function createMatch(
  free: Cell[],
  goal: number,
  winner: 'x' | 'o',
  random: () => number = Math.random
): Match | undefined {
  const open = new Set(free.map(key));
  const lines: Cell[][] = [];
  for (const start of free) {
    for (const [dc, dr] of DIRECTIONS) {
      const line = Array.from({ length: goal }, (_, i) => ({
        c: start.c + dc * i,
        r: start.r + dr * i,
      }));
      if (line.every((p) => open.has(key(p)))) lines.push(line);
    }
  }
  const line = lines[Math.floor(random() * lines.length)];
  const first = line?.[0];
  const last = line?.[goal - 1];
  if (!line || !first || !last) return undefined;

  const taken = new Set(line.map(key));
  const rest = free.filter((p) => !taken.has(key(p)));
  if (rest.length < goal - 1) return undefined;

  const loser = winner === 'x' ? 'o' : 'x';
  const moves: Move[] = [];
  // Bên thắng đi từ giữa hàng rồi nối dần ra hai đầu.
  let lo = Math.floor(goal / 2);
  let hi = lo;
  for (let turn = 0; turn < goal; turn += 1) {
    let at = lo;
    if (turn > 0) {
      if (hi === goal - 1 || (lo > 0 && random() < 0.5)) {
        lo -= 1;
        at = lo;
      } else {
        hi += 1;
        at = hi;
      }
    }
    const mine = line[at] ?? first;
    moves.push({ ...mine, side: winner });
    if (turn === goal - 1) break;
    // Bên kia đánh sát quân vừa đi; cộng chút ngẫu nhiên để các ván không giống nhau.
    let best = 0;
    let bestScore = Infinity;
    rest.forEach((p, i) => {
      const score = Math.max(Math.abs(p.c - mine.c), Math.abs(p.r - mine.r)) + random() * 0.9;
      if (score < bestScore) {
        best = i;
        bestScore = score;
      }
    });
    const reply = rest.splice(best, 1)[0];
    if (reply) moves.push({ ...reply, side: loser });
  }
  return { moves, line: [first, last] };
}
