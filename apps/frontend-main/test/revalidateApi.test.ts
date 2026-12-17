/**
 * Dựng lại theo yêu cầu (NEON-HM): hợp đồng ký giữa console và Worker `tsumind`, danh sách trắng đường, và
 * endpoint `POST /api/revalidate` fail closed.
 */
import handler, { dropSlug404 } from '../pages/api/revalidate';
import {
  REVALIDATE_HEADER,
  REVALIDATE_MAX_PATHS,
  isRevalidatablePath,
  parsePaths,
  signRevalidate,
  verifyRevalidate,
} from '../lib/revalidate';

const SECRET = 'test-revalidate-secret-not-real-0123456789';
const NOW = 1_800_000_000_000;

describe('isRevalidatablePath', () => {
  test.each([
    '/',
    '/blog',
    '/docs',
    '/projects',
    '/changelog',
    '/blog/bai-moi',
    '/docs/cai-dat',
    '/projects/tsufiles',
    '/apps/tsufiles',
    '/blog/chuyen-muc/tin-tuc',
  ])('%s ⇒ được', (p) => expect(isRevalidatablePath(p)).toBe(true));

  test.each([
    '/search',
    '/settings/profile',
    '/api/revalidate',
    '/blog/',
    '/blog/a/b',
    '/blog/Bai',
    '/blog/../admin',
    '/blog/a?x=1',
    'https://evil.example/blog/a',
    '//evil.example',
    '/people/tsumind',
    42,
  ])('%s ⇒ không', (p) => expect(isRevalidatablePath(p)).toBe(false));
});

describe('parsePaths', () => {
  test('khử trùng', () => expect(parsePaths(['/', '/', '/blog'])).toEqual(['/', '/blog']));
  test('rỗng / không phải mảng / có đường lạ / quá trần ⇒ null', () => {
    expect(parsePaths([])).toBeNull();
    expect(parsePaths('/')).toBeNull();
    expect(parsePaths(['/', '/search'])).toBeNull();
    const many = Array.from({ length: REVALIDATE_MAX_PATHS + 1 }, (_, i) => `/blog/b${i}`);
    expect(parsePaths(many)).toBeNull();
  });
});

describe('chữ ký', () => {
  const paths = ['/', '/blog/a'];
  test('đúng ⇒ qua', () => {
    expect(verifyRevalidate(SECRET, signRevalidate(SECRET, paths, NOW), paths, NOW)).toBe(true);
  });
  test('đổi đường, sai khoá, quá hạn, sai dạng ⇒ trượt', () => {
    const sig = signRevalidate(SECRET, paths, NOW);
    expect(verifyRevalidate(SECRET, sig, ['/', '/blog/b'], NOW)).toBe(false);
    expect(verifyRevalidate(`${SECRET}x`, sig, paths, NOW)).toBe(false);
    expect(verifyRevalidate(SECRET, sig, paths, NOW + 301_000)).toBe(false);
    expect(verifyRevalidate(SECRET, sig, paths, NOW - 301_000)).toBe(false);
    expect(verifyRevalidate(SECRET, undefined, paths, NOW)).toBe(false);
    expect(verifyRevalidate(SECRET, `${sig}x`, paths, NOW)).toBe(false);
  });
});

type MockRes = {
  statusCode: number;
  body: unknown;
  revalidated: string[];
  status(c: number): MockRes;
  json(b: unknown): MockRes;
  setHeader(): void;
  revalidate(p: string): Promise<void>;
};
function mockRes(fail: string[] = []): MockRes {
  const r: MockRes = {
    statusCode: 200,
    body: undefined,
    revalidated: [],
    status(c) {
      r.statusCode = c;
      return r;
    },
    json(b) {
      r.body = b;
      return r;
    },
    setHeader() {},
    async revalidate(p) {
      if (fail.includes(p)) throw new Error('Invalid response 404');
      r.revalidated.push(p);
    },
  };
  return r;
}
const call = async (opts: { method?: string; paths?: unknown; sig?: string }, res = mockRes()) => {
  const req = {
    method: opts.method ?? 'POST',
    body: { paths: opts.paths },
    headers: opts.sig ? { [REVALIDATE_HEADER]: opts.sig } : {},
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await handler(req as any, res as any);
  return res;
};

describe('POST /api/revalidate', () => {
  const prev = process.env.REVALIDATE_SECRET;
  afterEach(() => {
    if (prev === undefined) delete process.env.REVALIDATE_SECRET;
    else process.env.REVALIDATE_SECRET = prev;
  });

  test('chưa đặt bí mật (hoặc quá ngắn) ⇒ 503, không dựng gì', async () => {
    for (const v of [undefined, 'ngan']) {
      if (v === undefined) delete process.env.REVALIDATE_SECRET;
      else process.env.REVALIDATE_SECRET = v;
      const res = await call({ paths: ['/'], sig: signRevalidate('ngan', ['/']) });
      expect(res.statusCode).toBe(503);
      expect(res.revalidated).toEqual([]);
    }
  });

  test('không phải POST ⇒ 405', async () => {
    process.env.REVALIDATE_SECRET = SECRET;
    expect((await call({ method: 'GET' })).statusCode).toBe(405);
  });

  test('đường lạ ⇒ 400; không chữ ký / sai chữ ký ⇒ 401; không dựng gì', async () => {
    process.env.REVALIDATE_SECRET = SECRET;
    const bad = await call({ paths: ['/search'], sig: signRevalidate(SECRET, ['/search']) });
    expect(bad.statusCode).toBe(400);
    const none = await call({ paths: ['/'] });
    expect(none.statusCode).toBe(401);
    const wrong = await call({ paths: ['/'], sig: signRevalidate(`${SECRET}x`, ['/']) });
    expect(wrong.statusCode).toBe(401);
    expect([...bad.revalidated, ...none.revalidated, ...wrong.revalidated]).toEqual([]);
  });

  test('đúng chữ ký ⇒ dựng lại từng trang; trang lỗi không chặn trang khác', async () => {
    process.env.REVALIDATE_SECRET = SECRET;
    const paths = ['/', '/blog/da-go', '/blog'];
    const res = await call({ paths, sig: signRevalidate(SECRET, paths) }, mockRes(['/blog/da-go']));
    expect(res.statusCode).toBe(200);
    expect(res.revalidated).toEqual(['/', '/blog']);
    expect(res.body).toEqual({ revalidated: ['/', '/blog'], failed: ['/blog/da-go'] });
  });
});

test('dropSlug404 xoá bản 404 của trang slug ở cả apex và www, bỏ qua trang danh sách', async () => {
  const deleted: string[] = [];
  await dropSlug404(['/', '/blog', '/blog/a', '/docs/b'], {
    delete: async (k: Request) => {
      deleted.push(k.url);
      return true;
    },
  });
  expect(deleted.sort()).toEqual([
    'https://tsumind.com/blog/a',
    'https://tsumind.com/docs/b',
    'https://www.tsumind.com/blog/a',
    'https://www.tsumind.com/docs/b',
  ]);
  await expect(dropSlug404(['/blog/a'], undefined)).resolves.toBeUndefined();
});
