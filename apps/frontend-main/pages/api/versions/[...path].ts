import type { NextApiRequest, NextApiResponse } from 'next';

import { CONTENT, internalHeaders } from '../../../lib/services';
import {
  DURABLE_KEY,
  FRESH_MS,
  dropPair,
  fetchBytes,
  getPair,
  resetPair,
} from '../../../lib/versionsPair';

/**
 * INT1-a - bản kê phiên bản có chữ ký (tsumind-standards APP_INTEGRITY 2.1).
 *
 * `next.config.js` rewrite `/.well-known/tsudev/<tệp>` về đây:
 *   GET  versions.json | versions.json.sig | versions-jwks.json  → content-service
 *   POST raise/<sản phẩm>/<kênh>  (pipeline, header `x-versions-token`)
 *        → content-service `POST /api/pipeline/versions/<sản phẩm>/<kênh>`
 *   POST raise-oidc/<sản phẩm>/<kênh>  (pipeline, header `x-versions-oidc`: token OIDC của GitHub Actions)
 *        → content-service `POST /api/pipeline/versions-oidc/<sản phẩm>/<kênh>`
 *
 * Chữ ký phủ ĐÚNG các byte của versions.json, nên ở đây chuyển BYTE NGUYÊN VĂN - không
 * parse/serialize lại. `.json` và `.sig` được lấy THEO CẶP và đệm cùng nhau trong isolate:
 * phục vụ hai nửa từ hai lần dựng khác nhau là app thấy "chữ ký sai" và bỏ bản kê.
 * Upstream hỏng ⇒ phục vụ cặp cũ (app tự bỏ khi quá `expires_at`), giống lib/oidcPublicCache.
 *
 * VS1 mục 4 (CP4): bộ nhớ isolate mất khi isolate mới khởi động đúng lúc backend ngủ ⇒ 503. Cặp tốt gần nhất
 * nay được ghi BỀN vào R2 (`NEXT_INC_CACHE_R2_BUCKET`, khoá riêng ngoài tiền tố của OpenNext) MỖI KHI cặp đổi,
 * và đọc lại từ đó khi upstream hỏng mà isolate còn rỗng. Cặp được ghi thành MỘT đối tượng để hai nửa không
 * bao giờ lệch nhau.
 */
const FILES = new Set(['versions.json', 'versions.json.sig', 'versions-jwks.json']);
const PRODUCT_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
const CHANNEL_RE = /^[a-z][a-z0-9-]{1,23}$/;

// Hai đường nâng, mỗi đường một header và một route backend: bằng chứng của đường này không dùng được ở đường kia.
const RAISE = {
  raise: {
    header: 'x-versions-token',
    to: '/api/pipeline/versions',
    error: 'invalid_versions_token',
  },
  'raise-oidc': {
    header: 'x-versions-oidc',
    to: '/api/pipeline/versions-oidc',
    error: 'invalid_versions_oidc',
  },
} as const;

let jwks: { body: Buffer; at: number } | null = null;

export { DURABLE_KEY };

/** Chỉ cho test. */
export function _clearVersionsCache() {
  resetPair();
  jwks = null;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const segs = ([] as string[]).concat(req.query.path ?? []);

  if (req.method === 'GET' && segs.length === 1 && FILES.has(segs[0]!)) {
    const file = segs[0]!;
    const now = Date.now();
    if (file === 'versions-jwks.json') {
      if (!jwks || now - jwks.at > FRESH_MS) {
        try {
          jwks = { body: await fetchBytes(file), at: now };
        } catch {
          if (!jwks) return res.status(503).json({ error: 'versions_unavailable' });
        }
      }
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.status(200).send(jwks.body);
    }
    const p = await getPair(now);
    if (!p) {
      res.setHeader('Retry-After', '300');
      return res.status(503).json({ error: 'versions_unavailable' });
    }
    res.setHeader('Content-Type', file === 'versions.json' ? 'application/json' : 'text/plain');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).send(file === 'versions.json' ? p.body : p.sig);
  }

  const way = segs[0] === 'raise' || segs[0] === 'raise-oidc' ? RAISE[segs[0]] : null;
  if (req.method === 'POST' && segs.length === 3 && way) {
    const [, product, channel] = segs as [string, string, string];
    if (!PRODUCT_RE.test(product) || !CHANNEL_RE.test(channel)) {
      return res.status(400).json({ error: 'invalid_target' });
    }
    const token = req.headers[way.header];
    if (typeof token !== 'string' || !token) {
      return res.status(401).json({ error: way.error });
    }
    const url = `${CONTENT}${way.to}/${product}/${channel}`;
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: {
          ...internalHeaders('POST', url),
          'Content-Type': 'application/json',
          [way.header]: token,
        },
        // Trường `undefined` bị JSON.stringify bỏ: thân cũ (chỉ latest) không đổi. latest_pre: bản thử (HD-0212).
        body: JSON.stringify({
          latest: req.body?.latest,
          latest_pre: req.body?.latest_pre,
          url: req.body?.url,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (r.status === 200) dropPair(); // lượt đọc kế tiếp lấy bản kê mới
      return res.status(r.status).json(data);
    } catch {
      return res.status(502).json({ error: 'upstream_unavailable' });
    }
  }

  return res.status(404).json({ error: 'not_found' });
}
