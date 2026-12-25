import { createSky, type Sky, type SkyLayers, type SkyOptions, type SkySize } from './galaxy';

/**
 * Luồng riêng vẽ nền thiên hà. Vẽ ở luồng chính thì mỗi khung hình chen vào lúc trang phản hồi cú chạm: đo 25/12/2026
 * trên điện thoại tầm trung INP tăng từ 128 lên 248 ms (ngưỡng 200). Ở đây trang không phải chờ khung hình nào.
 */
export type SkyMessage =
  | { type: 'init'; layers: SkyLayers }
  | { type: 'scene'; options: SkyOptions; size: SkySize }
  | { type: 'size'; size: SkySize }
  | { type: 'run'; on: boolean };

const port = self as unknown as {
  onmessage: ((e: MessageEvent<SkyMessage>) => void) | null;
  postMessage: (m: 'ready') => void;
};

let layers: SkyLayers | undefined;
let sky: Sky | undefined;

port.onmessage = ({ data }) => {
  if (data.type === 'init') layers = data.layers;
  else if (data.type === 'scene') {
    if (!layers) return;
    sky?.stop();
    sky = createSky(layers, data.options, data.size);
    port.postMessage('ready');
  } else if (data.type === 'size') sky?.resize(data.size);
  else sky?.run(data.on);
};
