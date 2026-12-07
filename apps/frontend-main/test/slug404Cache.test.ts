/**
 * Lớp bọc Worker cache 404 của trang slug (lib/slug404Cache.ts). OpenNext không cache `notFound`, nên
 * thiếu lớp này thì mỗi lượt bot vào slug đã gỡ đều chạm Neon (đo 08/12/2026).
 */
import { cacheable, SLUG_404_TTL_SECONDS, withSlug404Cache } from '../lib/slug404Cache';

function memCache() {
  const m = new Map<string, Response>();
  return {
    store: m,
    match: async (k: Request) => m.get(k.url)?.clone(),
    put: async (k: Request, r: Response) => void m.set(k.url, r),
  };
}
const ctx = () => {
  const ps: Promise<unknown>[] = [];
  return { ps, waitUntil: (p: Promise<unknown>) => void ps.push(p) };
};

describe('cacheable', () => {
  test.each([
    ['https://tsumind.com/blog/bai-da-go', true],
    ['https://tsumind.com/docs/x/', true],
    ['https://tsumind.com/projects/y', true],
    ['https://tsumind.com/blog', false],
    ['https://tsumind.com/blog/a/b', false],
    ['https://tsumind.com/blog/a?x=1', false],
    ['https://tsumind.com/search', false],
  ])('%s ⇒ %s', (u, ok) => expect(cacheable(new Request(u))).toBe(ok));

  test('POST, lượt dựng lại nội bộ, có cookie phiên ⇒ không', () => {
    const u = 'https://tsumind.com/blog/a';
    expect(cacheable(new Request(u, { method: 'POST' }))).toBe(false);
    expect(cacheable(new Request(u, { headers: { 'x-prerender-revalidate': 'x' } }))).toBe(false);
    expect(
      cacheable(new Request(u, { headers: { cookie: '__Secure-next-auth.session-token=abc' } }))
    ).toBe(false);
  });
});

describe('withSlug404Cache', () => {
  test('404 ⇒ ghi cache 7 ngày; lượt sau KHÔNG gọi handler (không chạm backend)', async () => {
    const cache = memCache();
    const next = jest.fn(async () => new Response('khong co', { status: 404 }));
    const h = withSlug404Cache(next, () => cache);
    const c1 = ctx();
    expect((await h(new Request('https://tsumind.com/blog/a'), {}, c1)).status).toBe(404);
    await Promise.all(c1.ps);
    const stored = cache.store.get('https://tsumind.com/blog/a')!;
    expect(stored.headers.get('Cache-Control')).toContain(`s-maxage=${SLUG_404_TTL_SECONDS}`);
    expect((await h(new Request('https://tsumind.com/blog/a'), {}, ctx())).status).toBe(404);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('200 và 503 KHÔNG vào cache - trang thật và lỗi tạm thời luôn đi qua handler', async () => {
    const cache = memCache();
    for (const status of [200, 503]) {
      const next = jest.fn(async () => new Response('x', { status }));
      const h = withSlug404Cache(next, () => cache);
      await h(new Request('https://tsumind.com/blog/b'), {}, ctx());
      await h(new Request('https://tsumind.com/blog/b'), {}, ctx());
      expect(next).toHaveBeenCalledTimes(2);
    }
    expect(cache.store.size).toBe(0);
  });

  test('ngoài phạm vi ⇒ chuyển thẳng, không đụng cache', async () => {
    const getCache = jest.fn(memCache);
    const next = jest.fn(async () => new Response('x', { status: 404 }));
    await withSlug404Cache(next, getCache)(new Request('https://tsumind.com/khac'), {}, ctx());
    expect(getCache).not.toHaveBeenCalled();
  });
});
