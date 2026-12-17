// Gửi yêu cầu dựng lại tới Worker `tsumind` (NEON-HM). Logic thuần + lý do: ./revalidate.ts.
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { MAIN_URL } from '@tsumind/ui';

import { readRevalidateSecret } from '../../frontend-main/lib/revalidate';
import { revalidateRequest } from './revalidate';

type Fetcher = { fetch(req: Request): Promise<Response> };

/** Gửi yêu cầu dựng lại SAU lượt trả lời (waitUntil); không bao giờ ném. */
export function scheduleRevalidate(paths: readonly string[]): void {
  if (paths.length === 0) return;
  const prod = process.env.NODE_ENV === 'production';
  const secret = readRevalidateSecret(process.env);
  if (!secret) {
    // Rà độc lập: bỏ qua IM LẶNG thì trang cũ tới 24 giờ mà không ai biết - production phải ồn ào.
    if (prod) console.warn('[console] thiếu REVALIDATE_SECRET - không dựng lại trang công khai');
    return;
  }

  let binding: Fetcher | undefined;
  let waitUntil: ((p: Promise<unknown>) => void) | undefined;
  try {
    const cf = getCloudflareContext();
    // Service binding tới Worker `tsumind` (apps/console/wrangler.jsonc): không đi ra Internet công khai.
    binding = (cf.env as { TSUMIND_WEB?: Fetcher }).TSUMIND_WEB;
    waitUntil = (p) => cf.ctx.waitUntil(p);
  } catch {
    // `next dev`: không có ngữ cảnh Cloudflare ⇒ gọi thẳng site chính qua dev-proxy.
  }
  // Production CHỈ đi qua binding: fetch công khai giữa hai Worker cùng zone không đáng tin (lỗi 1042/đi vòng).
  if (prod && !binding) {
    console.error('[console] thiếu service binding TSUMIND_WEB - không dựng lại trang công khai');
    return;
  }
  const req = revalidateRequest(paths, secret, MAIN_URL);
  const run = (binding ? binding.fetch(req) : fetch(req))
    .then(async (r) => {
      const body = (await r.json().catch(() => ({}))) as { failed?: unknown };
      if (!r.ok) console.error(`[console] dựng lại trang công khai: HTTP ${r.status}`);
      else if (Array.isArray(body.failed) && body.failed.length)
        console.warn('[console] dựng lại lỗi (giữ bản cũ, tự dựng theo nhịp ISR):', body.failed);
    })
    .catch((e) =>
      console.error('[console] dựng lại trang công khai lỗi:', e instanceof Error ? e.message : e)
    );
  if (waitUntil) waitUntil(run);
}
