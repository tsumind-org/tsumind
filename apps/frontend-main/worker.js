// Điểm vào Worker của frontend-main: bọc worker OpenNext để cache 404 của trang slug ở Cache API và thay
// 404 thân trần của ISR bằng trang 404 thật.
// Lý do + giới hạn: lib/slug404Cache.ts. Dựng lại `.open-next/` (opennextjs-cloudflare build) TRƯỚC khi
// wrangler đóng gói tệp này - `scripts/deploy-frontend.js` làm đúng thứ tự đó.
import openNext from './.open-next/worker.js';
import { withSlug404Cache } from './lib/slug404Cache';
import { withNotFoundPage } from './lib/notFoundPage';

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

export default {
  // withNotFoundPage nằm TRONG lớp cache: bản 404 được cache là trang 404 đầy đủ (lib/notFoundPage.ts).
  fetch: withSlug404Cache(
    withNotFoundPage((request, env, ctx) => openNext.fetch(request, env, ctx)),
    () => caches.default
  ),
};
