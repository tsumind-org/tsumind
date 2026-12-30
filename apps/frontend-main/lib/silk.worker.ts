import { createSilk, type Silk, type SilkOptions, type SilkSize } from './silk';

/** Luồng riêng vẽ nền vải của chế độ Sáng: trang không phải chờ khung hình nào (cùng lý do với `galaxy.worker.ts`). */
export type SilkMessage =
  | { type: 'init'; canvas: OffscreenCanvas; size: SilkSize; options: SilkOptions }
  | { type: 'options'; options: SilkOptions }
  | { type: 'size'; size: SilkSize }
  | { type: 'run'; on: boolean };
export type SilkReply = 'ready' | 'lost';

const port = self as unknown as {
  onmessage: ((e: MessageEvent<SilkMessage>) => void) | null;
  postMessage: (m: SilkReply) => void;
};

let silk: Silk | undefined;

port.onmessage = ({ data, origin }) => {
  // Luồng riêng chỉ nhận tin từ trang đã tạo ra nó (`origin` rỗng); có nguồn khác thì bỏ (CodeQL js/missing-origin-check).
  if (origin !== '' && origin !== self.location.origin) return;
  if (data.type === 'init') {
    silk = createSilk(data.canvas, () => port.postMessage('lost'));
    if (!silk) return;
    silk.resize(data.size);
    silk.options(data.options);
    port.postMessage('ready');
  } else if (data.type === 'options') silk?.options(data.options);
  else if (data.type === 'size') silk?.resize(data.size);
  else silk?.run(data.on);
};
