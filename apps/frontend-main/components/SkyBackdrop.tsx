import React, { useEffect, useRef } from 'react';
import type { SkyMessage } from '../lib/galaxy.worker';

type Props = {
  /** Trang chủ: đủ độ sáng và nhịp hiệu ứng. Trang đọc chữ: mờ hơn, hiệu ứng thưa hơn. */
  full: boolean;
};

/** Thanh địa chỉ trên điện thoại co giãn khi cuộn: chừa dư chiều cao để không phải vẽ lại. */
const SPARE = 120;
/** Người dùng vừa chạm/bấm/gõ: nền dừng chừng này để trang phản hồi trước. */
const YIELD_MS = 400;
/** Con trỏ đang ở trên những thứ này là đang đọc hoặc thao tác, không phải vùng trống: bụi sao không chạy theo. */
const CONTENT =
  'a, button, input, select, textarea, label, summary, article, header, footer, h1, h2, h3, h4, p, li, table, pre, form, [role="dialog"], .bg-surface';

/**
 * Nền thiên hà của tsumind.com (chủ dự án 25/12/2026, ADR-0007). Chỉ khung + vòng đời; phần vẽ (`lib/galaxy.ts`) chạy ở
 * luồng riêng (`lib/galaxy.worker.ts`), tải SAU khi trang rảnh nên không cộng vào LCP và không chen vào phản hồi chạm.
 * Chưa tải xong, không có JavaScript, hoặc trình duyệt không vẽ được ở luồng riêng thì nền lưới (`.tsu-backdrop`) vẫn ở đó.
 *
 * Trang trí thuần tuý: `aria-hidden`, không bắt chuột, nằm dưới mọi nội dung. Cổng `id.` và `console.` không dùng.
 */
export default function SkyBackdrop({ full }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const scene = useRef<(() => void) | null>(null);
  const fullRef = useRef(full);

  // Đổi trang: giữ nguyên luồng vẽ, chỉ đổi cảnh.
  useEffect(() => {
    fullRef.current = full;
    scene.current?.();
  }, [full]);

  useEffect(() => {
    const el = box.current;
    const holder = tilt.current;
    if (!el || !holder) return undefined;
    if (!('transferControlToOffscreen' in HTMLCanvasElement.prototype)) return undefined;
    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvases: HTMLCanvasElement[] = [];
    const touch = window.matchMedia('(pointer: coarse)').matches;
    let worker: Worker | undefined;
    let yielding = 0;
    let timer = 0;
    let w = 0;
    let h = 0;

    // Chế độ Sáng không dùng thiên hà (nền bàn cờ, `CaroBackdrop.tsx`): không dựng luồng vẽ, đã dựng thì cho nghỉ.
    const isLight = () => root.getAttribute('data-theme') === 'light';
    const runs = () => !document.hidden && !isLight();
    const send = (m: SkyMessage, move: Transferable[] = []) => worker?.postMessage(m, move);

    /** Bề ngang đổi hoặc màn hình cao hơn phần đã vẽ thì mới tính là đổi cỡ. */
    const measure = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      if (nw === w && nh <= h) return false;
      w = nw;
      h = nh + (touch ? SPARE : 0);
      for (const cv of [canvases[0], canvases[2]]) {
        if (!cv) continue;
        cv.style.width = `${w}px`;
        cv.style.height = `${h}px`;
      }
      return true;
    };
    const size = () => ({ w, h, dpr: touch ? 1 : Math.min(window.devicePixelRatio || 1, 1.5) });

    const paint = () => {
      if (!worker) return;
      send({
        type: 'scene',
        size: size(),
        options: {
          light: root.getAttribute('data-theme') === 'light',
          full: fullRef.current,
          still: motion.matches,
          lite: touch,
        },
      });
      send({ type: 'run', on: runs() });
    };

    const boot = () => {
      // Canvas đã giao cho luồng riêng thì không lấy lại được, nên mỗi lần gắn khung là ba canvas mới.
      for (let i = 0; i < 3; i++) canvases.push(document.createElement('canvas'));
      const [sky, spiral, live] = canvases as [
        HTMLCanvasElement,
        HTMLCanvasElement,
        HTMLCanvasElement,
      ];
      spiral.className = 'tsu-sky-spin';
      measure();
      const layers = {
        sky: sky.transferControlToOffscreen(),
        spiral: spiral.transferControlToOffscreen(),
        live: live.transferControlToOffscreen(),
      };
      worker = new Worker(new URL('../lib/galaxy.worker.ts', import.meta.url));
      worker.onmessage = () => el.setAttribute('data-on', '');
      worker.onerror = () => el.removeAttribute('data-on');
      send({ type: 'init', layers }, [layers.sky, layers.spiral, layers.live]);
      el.prepend(sky);
      holder.append(spiral);
      el.append(live);
      paint();
    };

    const onResize = () => {
      if (worker && measure()) send({ type: 'size', size: size() });
    };
    const onVisible = () => send({ type: 'run', on: runs() });
    const onInput = () => {
      if (!yielding) {
        send({ type: 'run', on: false });
        el.setAttribute('data-yield', '');
      }
      window.clearTimeout(yielding);
      yielding = window.setTimeout(() => {
        yielding = 0;
        el.removeAttribute('data-yield');
        onVisible();
      }, YIELD_MS);
    };
    // Chỉ chuột: ngón tay che mất hiệu ứng, và bút/cảm ứng kéo là để cuộn. Gộp về một tin mỗi khung hình.
    let raf = 0;
    let at: { x: number; y: number } | null = null;
    const tell = () => {
      if (raf || motion.matches) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        send({ type: 'point', at });
      });
    };
    const onMove = (e: PointerEvent) => {
      const free =
        e.pointerType === 'mouse' && e.target instanceof Element && !e.target.closest(CONTENT);
      if (!free && !at) return;
      at = free ? { x: e.clientX, y: e.clientY } : null;
      tell();
    };
    const onLeave = () => {
      at = null;
      tell();
    };
    // Đã cuộn vào phần đọc: hạ độ sáng cả nền.
    const onScroll = () =>
      el.toggleAttribute('data-reading', window.scrollY > window.innerHeight * 0.35);

    // Đổi Sáng/Tối: để trang đổi màu và vẽ xong đã, nền theo sau một nhịp.
    let repaint = 0;
    const theme = new MutationObserver(() => {
      window.clearTimeout(repaint);
      repaint = window.setTimeout(() => {
        if (!worker && !isLight()) boot();
        else paint();
      }, 350);
    });
    theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    motion.addEventListener('change', paint);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onInput, { passive: true, capture: true });
    window.addEventListener('keydown', onInput, { passive: true, capture: true });
    onScroll();
    scene.current = paint;
    timer = window.setTimeout(() => {
      if (!isLight()) boot();
    }, 300);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(repaint);
      scene.current = null;
      theme.disconnect();
      motion.removeEventListener('change', paint);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      window.cancelAnimationFrame(raf);
      window.removeEventListener('pointerdown', onInput, { capture: true });
      window.removeEventListener('keydown', onInput, { capture: true });
      window.clearTimeout(yielding);
      worker?.terminate();
      el.removeAttribute('data-on');
      canvases.forEach((cv) => cv.remove());
    };
  }, []);

  return (
    <div ref={box} className="tsu-sky" data-full={full ? '' : undefined} aria-hidden="true">
      <div ref={tilt} className="tsu-sky-tilt" />
    </div>
  );
}
