import React, { useEffect, useRef } from 'react';
import type { SilkOptions } from '../lib/silk';
import type { SilkMessage, SilkReply } from '../lib/silk.worker';

/** Trình duyệt có thể thu hồi ngữ cảnh đồ hoạ khi máy thiếu bộ nhớ: dựng lại chừng này lần rồi thôi. */
const REBOOTS = 3;

/** Đọc màu token dạng `#rrggbb` thành ba kênh 0..1. */
function channels(hex: string): [number, number, number] {
  const n = parseInt(hex.trim().replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Nền vải lụa cuộn sóng, CHỈ ở chế độ Sáng (chế độ Tối là thiên hà, `SkyBackdrop.tsx`). Chỉ khung + vòng đời; phần vẽ
 * (`lib/silk.ts`) chạy ở luồng riêng, tải sau khi trang rảnh. Không có JavaScript hay WebGL 2 thì còn nền lưới tĩnh.
 *
 * Trang trí thuần tuý: `aria-hidden`, không bắt chuột, nằm dưới mọi nội dung.
 */
export default function SilkBackdrop({ full }: { full: boolean }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !('transferControlToOffscreen' in HTMLCanvasElement.prototype)) return undefined;
    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touch = window.matchMedia('(pointer: coarse)').matches;
    let worker: Worker | undefined;
    let canvas: HTMLCanvasElement | undefined;
    let boots = 0;

    const isLight = () => root.getAttribute('data-theme') === 'light';
    const send = (m: SilkMessage, move: Transferable[] = []) => worker?.postMessage(m, move);
    const run = () => send({ type: 'run', on: isLight() && !document.hidden });
    const size = () => ({ w: el.clientWidth, h: el.clientHeight });
    const options = (): SilkOptions => ({
      tint: channels(getComputedStyle(root).getPropertyValue('--primary')),
      still: motion.matches,
      lite: touch,
    });

    const drop = () => {
      worker?.terminate();
      worker = undefined;
      canvas?.remove();
      el.removeAttribute('data-on');
    };
    const boot = () => {
      if (worker || !isLight() || document.hidden || boots > REBOOTS) return;
      boots += 1;
      canvas = document.createElement('canvas');
      el.append(canvas);
      const off = canvas.transferControlToOffscreen();
      worker = new Worker(new URL('../lib/silk.worker.ts', import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<SilkReply>) => {
        if (data === 'ready') {
          el.setAttribute('data-on', '');
          return;
        }
        drop();
        boot();
      };
      worker.onerror = drop;
      send({ type: 'init', canvas: off, size: size(), options: options() }, [off]);
      run();
    };

    const wake = () => {
      boot();
      run();
    };
    const onMotion = () => send({ type: 'options', options: options() });
    const theme = new MutationObserver(wake);
    theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    // Khung ẩn (chế độ Tối) đo ra 0: bỏ qua, lúc hiện lại sẽ có số đo mới.
    const resize = new ResizeObserver(() => {
      const s = size();
      if (s.w && s.h) send({ type: 'size', size: s });
    });
    resize.observe(el);
    motion.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', wake);
    const timer = window.setTimeout(boot, 300);
    return () => {
      window.clearTimeout(timer);
      theme.disconnect();
      resize.disconnect();
      motion.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', wake);
      drop();
    };
  }, []);

  return (
    <div ref={box} className="tsu-silk" data-full={full ? '' : undefined} aria-hidden="true" />
  );
}
