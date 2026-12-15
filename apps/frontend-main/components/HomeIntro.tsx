import React, { useEffect, useRef } from 'react';
import { Logo, WORDMARK_LINE_RATIO } from '@tsumind/ui';

/**
 * Khối giới thiệu đầu trang chủ (chủ dự án 15/12/2026) - thay hero chữ "Phần mềm TsuMIND / Làm được, dùng được,
 * chơi được / câu mô tả / ô tìm".
 *
 * Màn đầu: cú lớn ở giữa, chữ TSUMIND có gạch chân ngay dưới. Cuộn xuống: cả hai cùng bay và thu nhỏ về chỗ logo
 * header (`.tsu-header-logo`); tới nơi thì chữ nằm ngang thân cú và hoà vào emblem thật của header (giống ảnh logo
 * gốc). Cuộn ngược lại thì tách ra như cũ.
 *
 * Cách làm: KHÔNG nhân bản ảnh, KHÔNG `position: fixed`. Hai mảnh nằm đúng chỗ trong luồng trang; mỗi khung hình
 * đặt `transform` = (vị trí mong muốn theo tiến độ cuộn) - (vị trí tự nhiên đã trôi lên theo trang). Đo một lần lúc
 * gắn + khi đổi cỡ cửa sổ, tính ở `requestAnimationFrame`, sự kiện cuộn `passive` ⇒ không layout lại khi cuộn.
 * Header đọc `--tsu-dock` (0 → 1) để hiện emblem đúng lúc hai mảnh tới nơi (globals.css, `:has(.tsu-intro)`).
 *
 * `prefers-reduced-motion: reduce` ⇒ không bay: khối đứng yên, header hiện emblem ngay (CSS tự lo, script thoát).
 * HTML dựng sẵn vẽ đủ ở khung hình đầu (không opacity 0, không hiệu ứng hiện dần - `banSacCong.test.ts`).
 */

// Vị trí chữ TSUMIND trên emblem (đo trên ảnh master: chữ rộng ~78% cạnh, tâm ở 49% ngang / 74% dọc).
const WORD_ON_EMBLEM = { width: 0.78, cx: 0.49, cy: 0.74 };
// Đoạn cuối hành trình: mảnh bay mờ dần, emblem header hiện dần (chồng nhau để không chớp).
const FADE_FROM = 0.9;

type Box = { x: number; y: number; w: number; h: number };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function HomeIntro() {
  const owl = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const pieces = [owl.current, word.current];
    if (!pieces[0] || !pieces[1]) return undefined;

    // Toạ độ TÀI LIỆU của hai mảnh khi chưa biến đổi + khung đích (toạ độ khung nhìn - header dính ở đỉnh).
    let start: Box[] = [];
    let end: Box[] = [];
    let distance = 1;
    let frame = 0;

    const measure = () => {
      for (const el of pieces) el!.style.transform = '';
      const y = window.scrollY;
      start = pieces.map((el) => {
        const r = el!.getBoundingClientRect();
        return { x: r.left, y: r.top + y, w: r.width, h: r.height };
      });
      const target = document.querySelector('.tsu-header-logo img');
      const t = target?.getBoundingClientRect();
      if (!t || t.width === 0) {
        end = [];
        return;
      }
      const ww = t.width * WORD_ON_EMBLEM.width;
      const wh = ww / WORDMARK_LINE_RATIO;
      end = [
        { x: t.left, y: t.top, w: t.width, h: t.height },
        {
          x: t.left + t.width * WORD_ON_EMBLEM.cx - ww / 2,
          y: t.top + t.height * WORD_ON_EMBLEM.cy - wh / 2,
          w: ww,
          h: wh,
        },
      ];
      // Hành trình dài bằng quãng cuộn để CẢ khối giới thiệu trôi khuất dưới header: hai mảnh luôn nằm trong
      // phần khối còn thấy được (không để lại khoảng trống không logo giữa header và "Sản phẩm").
      const box = pieces[0]!.closest('.tsu-intro')?.getBoundingClientRect();
      const bottom = box ? box.bottom + y : start[1]!.y + start[1]!.h;
      distance = Math.max(160, bottom - t.bottom);
    };

    const paint = () => {
      frame = 0;
      if (end.length === 0) {
        root.style.setProperty('--tsu-dock', '1');
        return;
      }
      const y = window.scrollY;
      const p = ease(clamp01(y / distance));
      const fade = clamp01((p - FADE_FROM) / (1 - FADE_FROM));
      pieces.forEach((el, i) => {
        const s = start[i]!;
        const e = end[i]!;
        if (p === 0) {
          el!.style.transform = '';
          el!.style.opacity = '';
          el!.style.zIndex = '';
          return;
        }
        // Chỉ nổi trên header (z-40) khi đang bay - xem globals.css `.tsu-intro-piece`.
        el!.style.zIndex = '50';
        const scale = lerp(1, e.w / s.w, p);
        const tx = lerp(s.x, e.x, p) - s.x;
        // Vị trí tự nhiên trên khung nhìn là `s.y - y`; bù phần trôi để mảnh đứng ở vị trí nội suy.
        const ty = lerp(s.y, e.y, p) - (s.y - y);
        el!.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
        el!.style.opacity = String(1 - fade);
      });
      root.style.setProperty('--tsu-dock', String(fade));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    measure();
    paint();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure);
    // Ảnh/phông nạp xong có thể dời bố cục: đo lại một lần khi trang tải hết.
    window.addEventListener('load', remeasure);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('load', remeasure);
      root.style.removeProperty('--tsu-dock');
      for (const el of pieces) {
        el!.style.transform = '';
        el!.style.opacity = '';
        el!.style.zIndex = '';
      }
    };
  }, []);

  return (
    <div className="tsu-intro relative flex min-h-[calc(78svh-4rem)] flex-col items-center justify-center px-4 py-12">
      <h1 className="sr-only">TsuMIND - hệ sinh thái phần mềm cho người Việt</h1>
      <div ref={owl} className="tsu-intro-piece" aria-hidden="true">
        <Logo variant="mark" size={240} className="tsu-intro-owl" />
      </div>
      <div ref={word} className="tsu-intro-piece mt-5" aria-hidden="true">
        <Logo variant="wordmark-line" size={56} />
      </div>
    </div>
  );
}
