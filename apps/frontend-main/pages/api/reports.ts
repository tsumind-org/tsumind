import type { NextApiRequest, NextApiResponse } from 'next';

import { clientIp } from '../../lib/clientIp';
import { CROSS_ORIGIN_ERROR, isSameOrigin } from '../../lib/sameOrigin';
import { CONTENT, internalHeaders } from '../../lib/services';

// POST /api/reports - BFF của "Báo cáo nội dung" (Phase BCND, ADR-0009).
//
// Chuyển thân JSON tới content-service `POST /api/reports`. Điểm bảo mật duy nhất ở đây: IP người báo cáo.
// Service CHỈ tin `x-tsu-client-ip` khi request mang internal token đúng, nên header đó phải do CHÍNH proxy này đặt
// từ `CF-Connecting-IP` (lib/clientIp.ts) - KHÔNG BAO GIỜ chuyển nguyên header client gửi. Thiếu bước này thì cả site
// dùng chung IP egress của Worker và giới hạn 5 báo cáo/giờ/IP gộp mọi người vào một xô.
const FIELDS = [
  'targetType',
  'targetSlug',
  'reason',
  'detail',
  'evidenceUrl',
  'contactEmail',
  'truthful',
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
  // Chỉ chuyển đúng các trường đã biết: không để client nhét trường lạ xuống service.
  const body: Record<string, unknown> = {};
  for (const k of FIELDS) if (src[k] !== undefined) body[k] = src[k];

  const ip = clientIp(req.headers, req.socket?.remoteAddress);
  const url = `${CONTENT}/api/reports`;
  try {
    const up = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...internalHeaders('POST', url),
        ...(ip ? { 'x-tsu-client-ip': ip } : {}),
      },
      body: JSON.stringify(body),
    });
    const ra = up.headers.get('retry-after');
    if (ra) res.setHeader('Retry-After', ra);
    const data = (await up.json().catch(() => ({}))) as Record<string, unknown>;
    return res.status(up.status).json(data);
  } catch {
    return res.status(502).json({ error: 'Chưa gửi được báo cáo - hãy thử lại sau' });
  }
}
