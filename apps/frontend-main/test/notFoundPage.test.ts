/**
 * Lớp bọc thay 404 thân trần của ISR bằng trang 404 thật (lib/notFoundPage.ts, PG-13). Đo production
 * 17/12/2026: `/blog/<slug lạ>` trả 28 byte "This page could not be found", không Content-Type.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { isBareNotFound, withNotFoundPage } from '../lib/notFoundPage';

const BARE = () => new Response('This page could not be found', { status: 404 });
const PAGE = () =>
  new Response('<html><form action="/search"></form></html>', {
    status: 404,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': "script-src 'self'",
      'set-cookie': 'x=1',
    },
  });

function upstream(routes: Record<string, () => Response>) {
  const calls: Request[] = [];
  const fn = async (req: Request) => {
    calls.push(req);
    const make = routes[new URL(req.url).pathname];
    return make ? make() : BARE();
  };
  return { calls, fn };
}

describe('isBareNotFound', () => {
  const r = (u: string, m = 'GET') => new Request(`https://tsumind.com${u}`, { method: m });
  test('404 không HTML của trang ⇒ có', () => {
    expect(isBareNotFound(r('/blog/khong-co'), BARE())).toBe(true);
    expect(isBareNotFound(r('/apps/khong-co', 'HEAD'), BARE())).toBe(true);
  });
  test('404 HTML, mã khác, POST, /api, /_next, chính /404 ⇒ không', () => {
    expect(isBareNotFound(r('/blog/x'), PAGE())).toBe(false);
    expect(isBareNotFound(r('/blog/x'), new Response('x', { status: 503 }))).toBe(false);
    expect(isBareNotFound(r('/blog/x', 'POST'), BARE())).toBe(false);
    expect(isBareNotFound(r('/api/posts/x'), BARE())).toBe(false);
    expect(isBareNotFound(r('/_next/static/x.js'), BARE())).toBe(false);
    expect(isBareNotFound(r('/404'), BARE())).toBe(false);
  });
});

describe('withNotFoundPage', () => {
  test('slug lạ ⇒ trang /404 đầy đủ, mã 404, giữ CSP của trang, bỏ Set-Cookie, không chuyển cookie', async () => {
    const up = upstream({ '/404': PAGE });
    const req = new Request('https://tsumind.com/blog/khong-co', {
      headers: { cookie: '__Secure-next-auth.session-token=abc' },
    });
    const res = await withNotFoundPage(up.fn)(req, {}, {});
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('action="/search"');
    expect(res.headers.get('content-security-policy')).toBe("script-src 'self'");
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(up.calls.map((c) => new URL(c.url).pathname)).toEqual(['/blog/khong-co', '/404']);
    expect(up.calls[1]?.headers.get('cookie')).toBeNull();
  });

  test('/404 hỏng (không HTML) ⇒ trả phản hồi gốc, không lặp', async () => {
    const up = upstream({});
    const res = await withNotFoundPage(up.fn)(new Request('https://tsumind.com/docs/x'), {}, {});
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('This page could not be found');
    expect(up.calls).toHaveLength(2);
  });

  test('trang thật đi thẳng, không gọi thêm', async () => {
    const up = upstream({ '/blog/co': () => new Response('ok', { status: 200 }) });
    const res = await withNotFoundPage(up.fn)(new Request('https://tsumind.com/blog/co'), {}, {});
    expect(res.status).toBe(200);
    expect(up.calls).toHaveLength(1);
  });
});

test('worker.js gắn lớp này TRONG lớp cache 404 (bản cache là trang đầy đủ)', () => {
  const src = readFileSync(join(__dirname, '..', 'worker.js'), 'utf8');
  expect(src).toMatch(/withSlug404Cache\(\s*withNotFoundPage\(/);
});
