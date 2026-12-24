// Bằng chứng đồng ý: lượt bấm ở trang đăng nhập ⇒ cookie ngắn hạn ⇒ NextAuth ghi vào auth-service khi đăng nhập THÀNH CÔNG.
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!';

import fs from 'fs';
import path from 'path';

import type { NextApiRequest, NextApiResponse } from 'next';
import { MAIN_URL } from '@tsumind/ui';

import { CONSENT_COOKIE, consentCookie, currentConsent, parseConsentCookie } from '../lib/consent';
import { PRIVACY_DOC_DATES, TERMS_DOC_DATES } from '../lib/legal';
import { saveConsent } from '../lib/consentServer';

jest.mock('@tsumind/ui', () => jest.requireActual('../../../packages/ui/src/lib/siteUrls'));

const root = new URL(MAIN_URL).hostname;

test('phiên bản lấy từ ngày cập nhật của văn bản, dạng YYYY-MM-DD', () => {
  const v = currentConsent();
  expect(v.termsVersion.split('-').reverse().join('/')).toBe(TERMS_DOC_DATES.updated);
  expect(v.privacyVersion.split('-').reverse().join('/')).toBe(PRIVACY_DOC_DATES.updated);
  expect(parseConsentCookie(`${v.termsVersion}.${v.privacyVersion}`)).toEqual(v);
});

test.each([undefined, '', '1', '2026-12-24', '2026-12-24.x', '2026-12-24.2026-12-25; a=b'])(
  'cookie hỏng %p ⇒ coi như chưa đồng ý',
  (raw) => expect(parseConsentCookie(raw)).toBeNull()
);

test('cookie dùng chung cho tên miền chính và cổng, không gắn cho tên miền lạ', () => {
  expect(consentCookie('x', 60, `id.${root}:8080`, true)).toBe(
    `${CONSENT_COOKIE}=x; Path=/; Max-Age=60; SameSite=Lax; Domain=${root}; Secure`
  );
  expect(consentCookie('x', 60, `gia${root}`, false)).not.toContain('Domain');
});

describe('saveConsent', () => {
  const goc = global.fetch;
  const goi = jest.fn();
  beforeEach(() => {
    goi.mockReset().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = goi as unknown as typeof fetch;
  });
  afterAll(() => {
    global.fetch = goc;
  });
  const chay = async (cookie: string | undefined, coSan?: string[]) => {
    const h: Record<string, unknown> = coSan ? { 'Set-Cookie': coSan } : {};
    const req = {
      cookies: cookie ? { [CONSENT_COOKIE]: cookie } : {},
      headers: { host: `id.${root}` },
    } as unknown as NextApiRequest;
    const res = {
      getHeader: (k: string) => h[k],
      setHeader: (k: string, v: unknown) => {
        h[k] = v;
      },
    } as unknown as NextApiResponse;
    await saveConsent(req, res, { name: 'alice' }, 'google');
    return h['Set-Cookie'] as string[] | undefined;
  };

  test('không bấm đồng ý ⇒ không ghi gì', async () => {
    expect(await chay(undefined)).toBeUndefined();
    expect(goi).not.toHaveBeenCalled();
  });

  test('ghi đúng phiên bản rồi xoá cookie, giữ cookie khác', async () => {
    const sc = await chay('2026-12-24.2026-12-25', ['phien=1']);
    const [url, init] = goi.mock.calls[0];
    expect(url).toMatch(/\/api\/identity\/consent$/);
    expect(JSON.parse(init.body)).toEqual({
      termsVersion: '2026-12-24',
      privacyVersion: '2026-12-25',
      method: 'google',
    });
    expect(init.headers.Authorization).toMatch(/^Bearer /);
    expect(sc?.[0]).toBe('phien=1');
    expect(sc?.[1]).toContain(`${CONSENT_COOKIE}=; Path=/; Max-Age=0`);
  });

  test('auth-service hỏng ⇒ không ném, đăng nhập vẫn đi tiếp', async () => {
    const im = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    goi.mockRejectedValue(new Error('mất mạng'));
    await expect(chay('2026-12-24.2026-12-25')).resolves.toBeDefined();
    expect(im).toHaveBeenCalled();
    im.mockRestore();
  });
});

test('trang đăng nhập ghi nhớ ở cả hai lối: ô đã tích, và nút Đồng ý và tiếp tục', () => {
  const login = fs.readFileSync(path.join(__dirname, '../../id/pages/login.tsx'), 'utf8');
  expect(login.match(/rememberConsent\(\);/g)).toHaveLength(2);
});
