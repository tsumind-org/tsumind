/**
 * Cache 404 của trang slug ở Cache API của Cloudflare (hạn mức Neon, 08/12/2026).
 *
 * Vì sao cần: OpenNext KHÔNG cache kết quả `notFound` của ISR - `writeCache` của nó gặp dữ liệu `null` thì
 * XOÁ khoá khỏi cache (node_modules/@opennextjs/aws/dist/adapters/cache.js). Nên `revalidate` của nhánh
 * `notFound` vô tác dụng ở đây: mỗi lượt bot vào một slug đã gỡ đều dựng lại trang ⇒ Worker → Render → Neon.
 * Đo 08/12: cùng một slug đã gỡ, ba lượt cách nhau 8 giây đều `x-nextjs-cache: MISS`. Mô phỏng trên lưu
 * lượng thật: không cache 404 ≈ 123 CU-giờ/tháng (vượt 100), cache 7 ngày ≈ 54.
 *
 * Chỉ giữ phản hồi 404 - trang thật không bao giờ đi qua cache này. Bỏ qua khi:
 * - không phải GET, có query, không phải trang slug của blog, docs, projects hay chuyên mục blog;
 * - lượt dựng lại nội bộ (`x-prerender-revalidate`, gọi qua WORKER_SELF_REFERENCE);
 * - có cookie phiên (tác giả/quản trị xem thử) - bot không có cookie.
 * Bài hẹn giờ trả 503 (không 404) nên không bị kẹt ở đây (`lib/isr.ts` notFoundResult).
 * Đăng/khôi phục một bài trùng slug từng 404 ⇒ vẫn 404 tới 7 ngày ở trung tâm đã ghi. `cache.delete` trong
 * Worker chỉ xoá ở MỘT trung tâm; xoá toàn cục: purge theo URL của zone (runbook ở docs/free-tier.md -
 * theo tài liệu Cloudflare cho Cache API trên tên miền riêng, CHƯA đo).
 */

export const SLUG_404_TTL_SECONDS = 7 * 24 * 60 * 60;

const SLUG_PATH = /^\/(blog|docs|projects|blog\/chuyen-muc)\/[^/]+\/?$/;

export type WaitUntil = { waitUntil(p: Promise<unknown>): void };
export type CacheLike = {
  match(key: Request): Promise<Response | undefined>;
  put(key: Request, res: Response): Promise<void>;
};
type Handler<E> = (req: Request, env: E, ctx: WaitUntil) => Promise<Response>;

/** Request này có dùng lớp cache 404 không. */
export function cacheable(req: Request): boolean {
  if (req.method !== 'GET') return false;
  if (req.headers.has('x-prerender-revalidate')) return false;
  if (/session-token(\.\d+)?=/.test(req.headers.get('cookie') ?? '')) return false;
  const url = new URL(req.url);
  return !url.search && SLUG_PATH.test(url.pathname);
}

export function withSlug404Cache<E>(next: Handler<E>, getCache: () => CacheLike): Handler<E> {
  return async (req, env, ctx) => {
    if (!cacheable(req)) return next(req, env, ctx);
    const url = new URL(req.url);
    const key = new Request(url.origin + url.pathname, { method: 'GET' });
    const cache = getCache();
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = await next(req, env, ctx);
    if (res.status !== 404) return res;
    const stored = new Response(res.clone().body, res);
    stored.headers.set('Cache-Control', `public, max-age=0, s-maxage=${SLUG_404_TTL_SECONDS}`);
    stored.headers.delete('Set-Cookie');
    ctx.waitUntil(cache.put(key, stored));
    return res;
  };
}
