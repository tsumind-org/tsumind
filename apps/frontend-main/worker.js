// Điểm vào Worker của frontend-main: bọc worker OpenNext để cache 404 của trang slug ở Cache API.
// Lý do + giới hạn: lib/slug404Cache.ts. Dựng lại `.open-next/` (opennextjs-cloudflare build) TRƯỚC khi
// wrangler đóng gói tệp này - `scripts/deploy-frontend.js` làm đúng thứ tự đó.
import openNext from './.open-next/worker.js';
import { withSlug404Cache } from './lib/slug404Cache';

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

export default {
  fetch: withSlug404Cache(
    (request, env, ctx) => openNext.fetch(request, env, ctx),
    () => caches.default
  ),
};
