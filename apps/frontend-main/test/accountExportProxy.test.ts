// Proxy `account/export`: chuyển nguyên văn, và phản hồi đứt giữa chừng KHÔNG được thành tệp rỗng mang mã 200.
import type { NextApiRequest, NextApiResponse } from 'next';

jest.mock('../lib/sessionCookie', () => ({
  readSessionToken: jest.fn(async () => ({ sub: 'a' })),
}));
jest.mock('../lib/sameOrigin', () => ({ isSameOrigin: () => true, CROSS_ORIGIN_ERROR: 'x' }));
jest.mock('../lib/identity', () => ({
  catchAllSegments: (p: string[]) => p,
  identityHeaders: async () => ({}),
}));

import handler from '../pages/api/account/[...path]';

const call = async (upstream: unknown) => {
  const realFetch = global.fetch;
  global.fetch = jest.fn(async () => upstream) as unknown as typeof fetch;
  const out = { status: 0, body: undefined as unknown, headers: {} as Record<string, string> };
  const res = {
    setHeader: (k: string, v: string) => void (out.headers[k.toLowerCase()] = v),
    status(c: number) {
      out.status = c;
      return this;
    },
    json: (b: unknown) => void (out.body = b),
    send: (b: unknown) => void (out.body = b),
  };
  const req = { method: 'POST', headers: {}, query: { path: ['account', 'export'] }, body: {} };
  try {
    await handler(req as unknown as NextApiRequest, res as unknown as NextApiResponse);
  } finally {
    global.fetch = realFetch;
  }
  return out;
};

test('chuyển nguyên văn thân phản hồi, cấm lưu cache', async () => {
  const raw = '{"format":"tsumind-account-export"}';
  const r = await call({ status: 200, ok: true, text: async () => raw });
  expect(r).toMatchObject({ status: 200, body: raw });
  expect(r.headers['cache-control']).toBe('no-store');
});

test('đứt giữa chừng ⇒ 502, không phải 200', async () => {
  const r = await call({
    status: 200,
    ok: true,
    text: async () => {
      throw new Error('terminated');
    },
  });
  expect(r.status).toBe(502);
});
