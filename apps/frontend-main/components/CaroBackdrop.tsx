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

    const draw = (d: string, kind: string) => {
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', d);
      path.setAttribute('pathLength', '1');
      path.setAttribute('class', kind);
      svg.append(path);
    };
    const middle = (p: Cell) => [(p.c + 0.5) * cell, (p.r + 0.5) * cell] as const;
    const place = (index: number) => {
      const m = match?.moves[index];
      if (!m) return;
      const [x, y] = middle(m);
      const s = cell * 0.23;
      if (m.side === 'x') {
        draw(`M${x - s} ${y - s}L${x + s} ${y + s}`, 'x');
        draw(`M${x + s} ${y - s}L${x - s} ${y + s}`, 'x second');
      } else {
        const q = cell * 0.25;
        draw(`M${x} ${y - q}a${q} ${q} 0 1 1 0 ${2 * q}a${q} ${q} 0 1 1 0 ${-2 * q}`, 'o');
      }
    };
    const strike = () => {
      if (!match) return;
      const [x1, y1] = middle(match.line[0]);
      const [x2, y2] = middle(match.line[1]);
      const k = (cell * 0.36) / Math.hypot(x2 - x1, y2 - y1);
      const dx = (x2 - x1) * k;
      const dy = (y2 - y1) * k;
      draw(`M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}`, 'win');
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
