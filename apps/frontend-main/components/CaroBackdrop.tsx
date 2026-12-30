import React, { useEffect, useRef } from 'react';
import { createMatch, freeCells, type Box, type Cell, type Match } from '../lib/caro';

/** Nhịp của ván cờ, tính bằng mili giây. Cố ý chậm: đây là nền, không phải trò chơi. */
const MOVE_MS = 2400;
const WIN_MS = 6500;
const CLEAR_MS = 2600;
/** Bề rộng cột nội dung (`max-w-6xl`): trang con chỉ đặt quân ở phần lề ngoài cột này. */
const COLUMN = 1152;
const HEADER = 64;
const SVG = 'http://www.w3.org/2000/svg';

const boxOf = (el: Element, pad: number): Box => {
  const b = el.getBoundingClientRect();
  return { left: b.left - pad, top: b.top - pad, right: b.right + pad, bottom: b.bottom + pad };
};

/**
 * Nền bàn cờ ca rô, CHỈ ở chế độ Sáng (chế độ Tối là thiên hà, `SkyBackdrop.tsx`). Ô cờ là lưới tĩnh `.tsu-backdrop`;
 * ở đây chỉ đặt quân: X và O lần lượt đi, đủ hàng thì gạch ngang, mờ đi rồi sang ván mới.
 *
 * Trang chủ: quân nằm quanh logo ở màn đầu, cuộn xuống thì ẩn và ván dừng. Trang con: chỉ ở lề ngoài cột nội dung,
 * màn hẹp không có lề thì không có quân. Quân không bao giờ nằm dưới chữ.
 */
export default function CaroBackdrop({ full }: { full: boolean }) {
  const box = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = box.current;
    if (!svg) return undefined;
    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer = 0;
    let width = 0;
    let cell = 64;
    let match: Match | undefined;
    let step = 0;
    let round = 0;

    const isLight = () => root.getAttribute('data-theme') === 'light';
    const isAway = () => full && window.scrollY > 80;
    const runs = () => isLight() && !document.hidden && !isAway();

    const add = (parent: Element, tag: string, attrs: Record<string, string | number>) => {
      const el = document.createElementNS(SVG, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      parent.append(el);
      return el;
    };
    const middle = (p: Cell) => [(p.c + 0.5) * cell, (p.r + 0.5) * cell] as const;
    // Một quân: ô bo góc, rồi ba lớp nét chồng nhau (cạnh dưới sẫm, thân, vệt sáng) cho ra khối nổi.
    const place = (index: number) => {
      const m = match?.moves[index];
      if (!m) return;
      const [x, y] = middle(m);
      const s = cell * 0.18;
      const q = cell * 0.2;
      const strokes =
        m.side === 'x'
          ? [`M${x - s} ${y - s}L${x + s} ${y + s}`, `M${x + s} ${y - s}L${x - s} ${y + s}`]
          : [`M${x} ${y - q}a${q} ${q} 0 1 1 0 ${2 * q}a${q} ${q} 0 1 1 0 ${-2 * q}`];
      const piece = add(svg, 'g', { class: `piece ${m.side}` });
      const half = cell * 0.42;
      add(piece, 'rect', {
        x: x - half,
        y: y - half,
        width: half * 2,
        height: half * 2,
        rx: cell * 0.14,
      });
      const layers = [
        ['edge', 0.13, 0.04],
        ['body', 0.13, 0],
        ['shine', 0.03, -0.025],
      ] as const;
      for (const [layer, thick, down] of layers)
        strokes.forEach((d, i) =>
          add(piece, 'path', {
            d,
            pathLength: 1,
            class: i ? `${layer} second` : layer,
            'stroke-width': cell * thick,
            transform: `translate(0 ${cell * down})`,
          })
        );
    };
    // Đủ hàng: gạch ngang, quân thắng nhún lần lượt dọc theo hàng, quân thua mờ đi.
    const strike = () => {
      if (!match) return;
      const { line, moves } = match;
      const side = moves[0]?.side ?? 'x';
      const [x1, y1] = middle(line[0]);
      const [x2, y2] = middle(line[1]);
      const k = (cell * 0.4) / Math.hypot(x2 - x1, y2 - y1);
      const dx = (x2 - x1) * k;
      const dy = (y2 - y1) * k;
      const pieces = svg.querySelectorAll<SVGGElement>('.piece');
      moves.forEach((m, i) => {
        const far = Math.max(Math.abs(m.c - line[0].c), Math.abs(m.r - line[0].r));
        if (m.side === side) pieces[i]?.style.setProperty('--turn', String(far));
      });
      svg.setAttribute('data-won', side);
      add(svg, 'path', {
        d: `M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}`,
        pathLength: 1,
        class: `win ${side}`,
        'stroke-width': cell * 0.06,
      });
    };

    /** Vùng được đặt quân, đo lại ở đầu mỗi ván vì logo và chữ có thể vừa đổi cỡ. */
    const areas = (): [Box[], Box[]] => {
      const bottom = window.innerHeight;
      if (full) {
        const ruler = document.querySelector('.tsu-intro-ruler')?.getBoundingClientRect();
        const pieces = [...document.querySelectorAll('.tsu-intro-piece')];
        const end = Math.min(bottom, ruler?.bottom ?? bottom);
        return [
          [{ left: 0, top: HEADER, right: width, bottom: end }],
          pieces.map((p) => boxOf(p, 12)),
        ];
      }
      const side = (width - COLUMN) / 2;
      return [
        [
          { left: 0, top: HEADER, right: side, bottom },
          { left: width - side, top: HEADER, right: width, bottom },
        ],
        [],
      ];
    };
    const deal = () => {
      width = svg.clientWidth;
      cell = parseFloat(getComputedStyle(root).getPropertyValue('--caro-cell')) || 64;
      const goal = full && width >= 1024 ? 5 : 3;
      match = createMatch(freeCells(...areas(), cell), goal, round % 2 ? 'o' : 'x');
      round += 1;
      step = 0;
      svg.replaceChildren();
      svg.removeAttribute('data-clear');
      svg.removeAttribute('data-won');
    };

    const wait = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(tick, ms);
    };
    function tick() {
      timer = 0;
      if (!runs()) return;
      if (!match) {
        deal();
        // Không đủ chỗ cho một hàng: để bàn cờ trống tới khi khung nhìn đổi cỡ.
        if (!match) return;
      }
      const total = (match as Match).moves.length;
      if (motion.matches) {
        svg?.replaceChildren();
        for (let i = 0; i < Math.min(5, total); i += 1) place(i);
        return;
      }
      if (step < total) {
        place(step);
        step += 1;
        wait(step === total ? 1300 : MOVE_MS);
      } else if (step === total) {
        strike();
        step += 1;
        wait(WIN_MS);
      } else {
        svg?.setAttribute('data-clear', '');
        match = undefined;
        wait(CLEAR_MS);
      }
    }

    const wake = () => {
      svg.toggleAttribute('data-away', isAway());
      if (!runs()) {
        window.clearTimeout(timer);
        timer = 0;
      } else if (!timer) wait(900);
    };
    const restart = () => {
      match = undefined;
      svg.replaceChildren();
      window.clearTimeout(timer);
      timer = 0;
      wake();
    };
    // Chỉ bề ngang: thanh địa chỉ điện thoại co giãn làm đổi chiều cao liên tục.
    const onResize = () => {
      if (svg.clientWidth && svg.clientWidth !== width) restart();
    };
    const theme = new MutationObserver(wake);
    theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    motion.addEventListener('change', restart);
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', onResize);
    restart();
    return () => {
      window.clearTimeout(timer);
      theme.disconnect();
      motion.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', onResize);
      svg.replaceChildren();
    };
  }, [full]);

  return (
    <svg ref={box} className="tsu-caro" data-full={full ? '' : undefined} aria-hidden="true" />
  );
}
