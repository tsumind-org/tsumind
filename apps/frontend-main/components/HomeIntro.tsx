import React, { useEffect, useRef } from 'react';
import { Logo, WORDMARK_LINE_RATIO } from '@tsumind/ui';
import { flight, nextDocked, thresholds, wordTarget } from '../lib/introDock';
import type { Box } from '../lib/introDock';

/**
 * Khối giới thiệu đầu trang chủ (chủ dự án 15/12/2026, làm lại chuyển động 16/12/2026).
 *
 * Màn đầu: cú lớn ở giữa, chữ TSUMIND có gạch chân ngay dưới. Cuộn xuống: cả hai TỰ thu vào chỗ logo header
 * (`.tsu-header-logo`) rồi hoà vào emblem thật ở đó. Cuộn về đầu trang: tự phóng lớn ra giữa như cũ.
 *
 * Vì sao không tính vị trí theo thanh cuộn nữa: trình duyệt cuộn trang ở luồng riêng, còn JavaScript bù vị trí thì
 * chạy sau một nhịp - logo rung và trễ ở mọi lần cuộn (lỗi chủ dự án báo 16/12/2026). Nay:
 *  - hai mảnh GHIM vào khung nhìn (`position: fixed`), thanh cuộn không kéo chúng đi nên không có gì để bù;
 *  - cuộn chỉ so một con số với ngưỡng; qua ngưỡng thì đổi thuộc tính MỘT lần, phần bay là transition `transform` +
 *    `opacity` của CSS (GPU chạy, đảo chiều giữa chừng vẫn mượt);
 *  - đo bố cục bằng `ResizeObserver` trên chính khối này, KHÔNG bằng sự kiện `resize`: thanh địa chỉ trên điện
 *    thoại co giãn khi cuộn cũng bắn `resize`, đo lại giữa chuyến bay là khựng hình (khối cao theo `svh` nên đứng yên).
 *
 * `prefers-reduced-motion: reduce` hoặc không có JavaScript ⇒ khối nằm yên trong luồng trang, không ghim, không bay,
 * logo header hiện bình thường (globals.css). HTML dựng sẵn vẽ đủ ở khung hình đầu (`banSacCong.test.ts`).
 */

// Dài hơn mọi transition của `.tsu-intro-stage` (globals.css) một chút - hết bay thì gỡ lớp nổi.
const FLIGHT_MS = 700;

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

export default function HomeIntro() {
  const intro = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const owlRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const block = intro.current;
    const stage = stageRef.current;
    const owl = owlRef.current;
    const word = wordRef.current;
    if (!block || !stage || !owl || !word) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let docked = false;
    let at = thresholds(0);
    let timer = 0;

    const apply = () => {
      stage.toggleAttribute('data-docked', docked);
      root.dataset.tsuIntro = docked ? 'docked' : 'top';
    };

    const land = () => {
      window.clearTimeout(timer);
      stage.removeAttribute('data-flying');
    };

    const onScroll = () => {
      const next = nextDocked(docked, window.scrollY, at);
      if (next === docked) return;
      docked = next;
      stage.setAttribute('data-flying', '');
      apply();
      window.clearTimeout(timer);
      timer = window.setTimeout(land, FLIGHT_MS);
    };

    const measure = () => {
      // Đo ở tư thế đứng giữa, không transition: gỡ cờ trước khi đọc, đặt lại ngay trong cùng khung hình.
      land();
      stage.removeAttribute('data-docked');
      const b = boxOf(block);
      const top = b.y + window.scrollY;
      stage.style.setProperty('--intro-top', `${top}px`);
      stage.style.setProperty('--intro-height', `${b.h}px`);
      stage.setAttribute('data-live', '');

      const w = boxOf(word);
      const logo = document.querySelector('.tsu-header-logo img');
      if (logo) {
        const target = boxOf(logo);
        const legs = [
          [owl, flight(boxOf(owl), target)],
          [word, flight(w, wordTarget(target, WORDMARK_LINE_RATIO))],
        ] as const;
        for (const [el, f] of legs) {
          el.style.setProperty('--fly-x', `${f.tx}px`);
          el.style.setProperty('--fly-y', `${f.ty}px`);
          el.style.setProperty('--fly-scale', String(f.scale));
        }
      }
      at = thresholds(top + b.h - (w.y + w.h));
      docked = nextDocked(docked, window.scrollY, at);
      apply();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(block);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
      delete root.dataset.tsuIntro;
    };
  }, []);

  return (
    <div ref={intro} className="tsu-intro">
      <h1 className="sr-only">TsuMIND - hệ sinh thái phần mềm cho người Việt</h1>
      <div ref={stageRef} className="tsu-intro-stage" aria-hidden="true">
        <div ref={owlRef} className="tsu-intro-piece">
          <Logo variant="mark" size={240} className="tsu-intro-owl" />
        </div>
        <div ref={wordRef} className="tsu-intro-piece mt-5">
          <Logo variant="wordmark-line" size={56} />
        </div>
      </div>
    </div>
  );
}
