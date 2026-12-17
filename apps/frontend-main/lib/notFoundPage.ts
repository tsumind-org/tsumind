/**
 * Thay 404 thân trần bằng trang 404 thật (PG-13, UX3-c; đo production 17/12/2026).
 *
 * Vì sao cần: trên OpenNext, Next chạy ở chế độ minimal và không có `routerServerContext.render404`, nên
 * `notFound: true` của trang ISR (`/blog/<slug>`, `/docs/<slug>`, `/projects/<slug>`, `/apps/<slug>`,
 * `/blog/chuyen-muc/<slug>`) rơi về `res.end('This page could not be found')`
 * (node_modules/next/dist/server/route-modules/pages/pages-handler.js) - 28 byte chữ trần, KHÔNG
 * `Content-Type`, không ô tìm, không đường về. Đường lạ khác (`/abc`) vẫn ra `pages/404.tsx` đúng.
 *
 * Cách làm: phản hồi 404 cho GET/HEAD mà không phải HTML ⇒ lấy `/404` (trang tĩnh dựng sẵn) qua chính
 * Worker và trả NGUYÊN phản hồi đó (giữ header CSP của nó), mã 404. Trang 404 không mang nonce - script
 * nội tuyến duy nhất đi qua hash trong CSP - nên lớp cache 404 (lib/slug404Cache.ts) giữ nó được.
 * Không chạm `/api/*`, `/_next/*` (404 của chúng là dữ liệu, không phải trang), và không gọi lại khi
 * chính `/404` hỏng (tránh vòng lặp); lấy `/404` lỗi ⇒ trả phản hồi gốc.
 */

type Handler<E, C> = (req: Request, env: E, ctx: C) => Promise<Response>;

export const NOT_FOUND_PATH = '/404';

/** Phản hồi này có phải 404 thân trần của trang (cần thay) không. */
export function isBareNotFound(req: Request, res: Response): boolean {
  if (res.status !== 404) return false;
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const { pathname } = new URL(req.url);
  if (
    pathname === NOT_FOUND_PATH ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/')
  ) {
    return false;
  }
  return !(res.headers.get('content-type') ?? '').includes('text/html');
}

export function withNotFoundPage<E, C>(next: Handler<E, C>): Handler<E, C> {
  return async (req, env, ctx) => {
    const res = await next(req, env, ctx);
    if (!isBareNotFound(req, res)) return res;
    const url = new URL(req.url);
    // Không chuyển cookie/header của người gọi: trang 404 giống nhau cho mọi người.
    const page = await next(
      new Request(url.origin + NOT_FOUND_PATH, { method: req.method }),
      env,
      ctx
    );
    if (!(page.headers.get('content-type') ?? '').includes('text/html')) return res;
    const out = new Response(page.body, page);
    out.headers.delete('Set-Cookie');
    return new Response(out.body, { status: 404, headers: out.headers });
  };
}
