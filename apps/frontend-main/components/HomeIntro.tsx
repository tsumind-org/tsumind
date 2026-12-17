import React, { useEffect, useRef } from 'react';
import { Logo, WORDMARK_LINE_RATIO } from '@tsumind/ui';
import { collapse, flight, nextDocked, thresholds, wordTarget } from '../lib/introDock';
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
 *  - thu vào thì khối CO LẠI để phần "Sản phẩm của TsuMIND" tự đẩy lên sát header, phóng ra thì giãn về và đẩy phần
 *    đó xuống chỗ cũ (chủ dự án 16/12/2026: trước đó khối giữ nguyên chiều cao nên để lại một khoảng trống lớn).
 *    Bố cục đo trên "thước" `.tsu-intro-ruler` (luôn cao bằng khối lúc mở) nên khối co giãn không làm đo lại, và
 *    trang tắt neo cuộn (`overflow-anchor`) để trình duyệt không tự bù vị trí cuộn khi khối co - bù là thanh cuộn
 *    tụt về 0, logo phóng ra, khối giãn, rồi lại thu: vòng lặp.
 *
 * `prefers-reduced-motion: reduce` hoặc không có JavaScript ⇒ khối nằm yên trong luồng trang, không ghim, không bay,
 * logo header hiện bình thường (globals.css). HTML dựng sẵn vẽ đủ ở khung hình đầu (`banSacCong.test.ts`).
 */

// Dài hơn mọi transition của `.tsu-intro-stage` (globals.css) một chút - hết bay thì gỡ lớp nổi.
const FLIGHT_MS = 700;
// Chiều cao còn lại của khối khi đã co hết (khoảng thở giữa header và tiêu đề "Sản phẩm").
const REST_PX = 16;

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

export default function HomeIntro() {
  const intro = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const owlRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const block = intro.current;
    const ruler = rulerRef.current;
    const stage = stageRef.current;
    const owl = owlRef.current;
    const word = wordRef.current;
    if (!block || !ruler || !stage || !owl || !word) return undefined;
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

    const shrink = () => {
      const c = collapse(window.scrollY, ruler.offsetHeight, REST_PX, at.dock);
      block.style.setProperty('--intro-docked', `${c.height}px`);
      if (!c.shift) return;
      // Khối đã khuất hẳn: co tức thì và trừ vị trí cuộn trong cùng khung hình - mắt không thấy gì đổi.
      const animated = block.hasAttribute('data-anim');
      block.removeAttribute('data-anim');
      root.dataset.tsuIntro = 'docked';
      void block.offsetHeight;
      window.scrollBy({ top: -c.shift, behavior: 'instant' });
      if (animated) window.requestAnimationFrame(() => block.setAttribute('data-anim', ''));
    };

    const onScroll = () => {
      const next = nextDocked(docked, window.scrollY, at);
      if (next === docked) return;
      docked = next;
      if (docked) shrink();
      stage.setAttribute('data-flying', '');
      apply();
      window.clearTimeout(timer);
      timer = window.setTimeout(land, FLIGHT_MS);
    };

    const measure = () => {
      // Đo ở tư thế đứng giữa, không transition: gỡ cờ trước khi đọc, đặt lại ngay trong cùng khung hình.
      land();
      stage.removeAttribute('data-docked');
      const b = boxOf(ruler);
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
    // Lần đầu (kể cả trình duyệt khôi phục vị trí cuộn giữa trang) đặt thẳng tư thế, KHÔNG co giãn có chuyển động;
    // bật chuyển động chiều cao từ khung hình kế.
    block.setAttribute('data-live', '');
    const raf = window.requestAnimationFrame(() => block.setAttribute('data-anim', ''));
    const observer = new ResizeObserver(measure);
    observer.observe(ruler);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(raf);
      block.removeAttribute('data-live');
      block.removeAttribute('data-anim');
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
      delete root.dataset.tsuIntro;
    };
  }, []);

  return (
    <div ref={intro} className="tsu-intro">
      <div ref={rulerRef} className="tsu-intro-ruler" aria-hidden="true" />
      <h1 className="sr-only">TsuMIND - hệ sinh thái phần mềm cho người Việt</h1>
      <div ref={stageRef} className="tsu-intro-stage" aria-hidden="true">
        <div ref={owlRef} className="tsu-intro-piece">
          <Logo variant="mark" size={240} className="tsu-intro-owl" priority />
        </div>
        <div ref={wordRef} className="tsu-intro-piece mt-5">
          <Logo variant="wordmark-line" size={56} />
        </div>
      </div>
    </div>
  );
}
