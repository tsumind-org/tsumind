// Phía máy chủ của `lib/consent.ts`, gọi từ `events.signIn` của NextAuth.
import type { NextApiRequest, NextApiResponse } from 'next';

import { CONSENT_COOKIE, consentCookie, parseConsentCookie } from './consent';
import { identityHeaders } from './identity';
import { IDENTITY, internalHeaders } from './services';

/**
 * Ghi bằng chứng đồng ý cho tài khoản VỪA đăng nhập, rồi xoá cookie. Không có cookie ⇒ không ghi: người đó không bấm
 * đồng ý ở lượt này. Hỏng thì chỉ ghi log, không chặn đăng nhập; lần đăng nhập sau người dùng lại bấm đồng ý.
 */
export async function saveConsent(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { name?: string | null },
  method: string
): Promise<void> {
  const consent = parseConsentCookie(req.cookies?.[CONSENT_COOKIE]);
  if (!consent || !user.name) return;
  const had = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', [
    ...(Array.isArray(had) ? had : had ? [String(had)] : []),
    consentCookie('', 0, req.headers.host ?? '', process.env.NODE_ENV === 'production'),
  ]);
  try {
    const url = `${IDENTITY}/api/identity/consent`;
    const { role, sessionVersion } = user as { role?: string; sessionVersion?: number };
    const upstream = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders('POST', url),
        ...(await identityHeaders({ name: user.name, role, sessionVersion })),
      },
      body: JSON.stringify({ ...consent, method }),
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) console.error('[dong-y] không ghi được bằng chứng đồng ý:', upstream.status);
  } catch (e) {
    console.error('[dong-y] không ghi được bằng chứng đồng ý:', e instanceof Error ? e.name : e);
  }
}
