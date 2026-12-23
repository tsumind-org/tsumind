// Trang "Liên hệ hợp tác": đủ sản phẩm, nhu cầu khớp service, BFF chỉ chuyển trường đã biết.
import { readFileSync } from 'fs';
import { join } from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { ECOSYSTEM_APPS, ECO_GAMES } from '../../../packages/ui/src/lib/ecosystem';
import { MESSAGE_MAX, MESSAGE_MIN, PARTNER_PRODUCTS, PARTNER_TOPICS } from '../lib/hopTac';
import handler from '../pages/api/hop-tac';

jest.mock('@tsumind/ui', () => jest.requireActual('../../../packages/ui/src/lib/ecosystem'));

const read = (...p: string[]) => readFileSync(join(__dirname, '..', ...p), 'utf8');
const service = read('..', '..', 'services', 'auth-service', 'src', 'partnerInquiry.ts');

test('mọi ứng dụng và trò chơi có trang hợp tác, id không trùng', () => {
  const ids = PARTNER_PRODUCTS.map((p) => p.id);
  expect(ids).toEqual([...ECOSYSTEM_APPS, ...ECO_GAMES].map((p) => p.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test('nhu cầu và giới hạn độ dài khớp auth-service', () => {
  for (const t of PARTNER_TOPICS) expect(service).toContain(`${t.value}: '${t.label}'`);
  expect(service).toContain(
    `v.message.length < ${MESSAGE_MIN} || v.message.length > ${MESSAGE_MAX}`
  );
});

test.each(['EcoAppCard.tsx', 'EcoGameCard.tsx'])('thẻ %s có nút Liên hệ hợp tác', (f) => {
  expect(read('components', f)).toContain('<PartnerLink');
});

describe('BFF /api/hop-tac', () => {
  const realFetch = global.fetch;
  const goi = jest.fn();
  beforeEach(() => {
    goi.mockReset().mockResolvedValue(new Response('{"code":"HT-ABCDEF"}', { status: 201 }));
    global.fetch = goi as unknown as typeof fetch;
  });
  afterAll(() => {
    global.fetch = realFetch;
  });
  const run = async (over: Partial<NextApiRequest>) => {
    const out = { status: 0, body: {} as Record<string, unknown> };
    const res = {
      setHeader: () => res,
      status: (s: number) => ((out.status = s), res),
      json: (b: Record<string, unknown>) => ((out.body = b), res),
    };
    await handler(
      {
        method: 'POST',
        headers: { 'sec-fetch-site': 'same-origin', 'cf-connecting-ip': '203.0.113.7' },
        body: {},
        ...over,
      } as NextApiRequest,
      res as unknown as NextApiResponse
    );
    return out;
  };

  test('khác nguồn gốc hoặc không phải POST thì không gọi service', async () => {
    expect((await run({ headers: { 'sec-fetch-site': 'cross-site' } })).status).toBe(403);
    expect((await run({ method: 'GET' })).status).toBe(405);
    expect((await run({ body: { product: 'khong-co' } })).status).toBe(400);
    expect(goi).not.toHaveBeenCalled();
  });

  test('chuyển tên sản phẩm theo danh bạ, bỏ trường lạ, giữ IP thật', async () => {
    const r = await run({ body: { product: 'files', topic: 'KHAC', to: 'nan-nhan@x.vn' } });
    expect(r).toEqual({ status: 201, body: { code: 'HT-ABCDEF' } });
    const [url, init] = goi.mock.calls[0];
    expect(url).toMatch(/\/api\/identity\/partner-inquiry$/);
    expect(JSON.parse(init.body)).toEqual({
      topic: 'KHAC',
      product: PARTNER_PRODUCTS.find((p) => p.id === 'files')!.name,
    });
    expect(init.headers['x-forwarded-for']).toBe('203.0.113.7');
  });

  test('service không trả lời thì 502, không ném', async () => {
    goi.mockRejectedValue(new Error('mất mạng'));
    expect((await run({ body: { topic: 'KHAC' } })).status).toBe(502);
  });
});
