import type { NextApiRequest, NextApiResponse } from 'next';

import { clientIp } from '../../lib/clientIp';
import { PARTNER_PRODUCTS } from '../../lib/hopTac';
import { CROSS_ORIGIN_ERROR, isSameOrigin } from '../../lib/sameOrigin';
import { IDENTITY, internalHeaders } from '../../lib/services';

// POST /api/hop-tac - BFF của biểu mẫu "Liên hệ hợp tác". Chỉ chuyển các trường đã biết; tên sản phẩm lấy từ danh bạ,
// không nhận từ người gửi. IP đặt từ CF-Connecting-IP để service giới hạn tần suất đúng từng người.
const FIELDS = [
  'topic',
  'name',
  'organization',
  'email',
  'phone',
  'message',
  'consent',
  'turnstileToken',
] as const;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }
  if (!isSameOrigin(req.headers)) return res.status(403).json({ error: CROSS_ORIGIN_ERROR });
  const src = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const body: Record<string, unknown> = {};
  for (const k of FIELDS) if (src[k] !== undefined) body[k] = src[k];
  if (src.product) {
    const p = PARTNER_PRODUCTS.find((x) => x.id === src.product);
    if (!p) return res.status(400).json({ error: 'Sản phẩm không hợp lệ' });
    body.product = p.name;
  }

  const ip = clientIp(req.headers, req.socket?.remoteAddress);
  const url = `${IDENTITY}/api/identity/partner-inquiry`;
  try {
    const up = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...internalHeaders('POST', url),
        ...(ip ? { 'x-forwarded-for': ip } : {}),
      },
      body: JSON.stringify(body),
    });
    const ra = up.headers.get('retry-after');
    if (ra) res.setHeader('Retry-After', ra);
    const data = (await up.json().catch(() => ({}))) as Record<string, unknown>;
    return res.status(up.status).json(data);
  } catch {
    return res.status(502).json({ error: 'Chưa gửi được - hãy thử lại sau' });
  }
}
