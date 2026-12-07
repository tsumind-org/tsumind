/**
 * Hợp đồng 404 có mã giữa content-service và BFF (hạn mức Neon, 07/12/2026).
 *
 * Trước bản vá, MỌI 404 là `failed` ⇒ trang slug ném ⇒ 503 không cache ⇒ mỗi lượt bot vào một slug đã gỡ
 * đều chạm Neon. Nhưng 404 do ROUTE HỎNG (bảng tiền tố backend-bundle thiếu) phải vẫn là lỗi: coi nó là
 * "không có bài" thì mọi bài thật bị cache 404 suốt 7 ngày.
 */
import { api } from '../lib/api';
import { isUpstreamUnavailable, notFoundResult, REVALIDATE_NOT_FOUND_SECONDS } from '../lib/isr';

const realFetch = global.fetch;
afterEach(() => {
  global.fetch = realFetch;
  jest.restoreAllMocks();
});

function mockFetch(status: number, body: string, type = 'application/json') {
  global.fetch = jest.fn(
    async () => new Response(body, { status, headers: { 'content-type': type } })
  ) as typeof fetch;
}

describe('getJSON: 404 có mã ⇒ absent, không phải lỗi', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));

  test('NOT_FOUND ⇒ failed:false, absent NOT_FOUND', async () => {
    mockFetch(404, JSON.stringify({ error: 'Post not found', code: 'NOT_FOUND' }));
    expect(await api.post('bai-da-go')).toEqual({ data: null, failed: false, absent: 'NOT_FOUND' });
  });

  test('SCHEDULED ⇒ absent SCHEDULED', async () => {
    mockFetch(404, JSON.stringify({ error: 'Post not found', code: 'SCHEDULED' }));
    expect((await api.doc('hen-gio')).absent).toBe('SCHEDULED');
  });

  test('404 KHÔNG mã (route hỏng, HTML của Express) ⇒ vẫn failed', async () => {
    mockFetch(404, '<pre>Cannot GET /api/posts/x</pre>', 'text/html');
    expect(await api.post('x')).toEqual({ data: null, failed: true });
  });

  test('404 JSON với mã lạ ⇒ vẫn failed', async () => {
    mockFetch(404, JSON.stringify({ error: 'x', code: 'SOMETHING_ELSE' }));
    expect((await api.project('x')).failed).toBe(true);
  });

  test('200 ⇒ dữ liệu, không absent', async () => {
    mockFetch(200, JSON.stringify({ slug: 'a' }));
    expect(await api.post('a')).toEqual({ data: { slug: 'a' }, failed: false });
  });
});

test('notFoundResult: NOT_FOUND ⇒ 404; CHỈ SCHEDULED ⇒ ném 503 (không mã nào khác - ném thì ISR giữ bản 200 cũ)', () => {
  expect(notFoundResult('NOT_FOUND', '/blog/[slug]')).toEqual({
    notFound: true,
    revalidate: REVALIDATE_NOT_FOUND_SECONDS,
  });
  let err: unknown;
  try {
    notFoundResult('SCHEDULED', '/blog/[slug]');
  } catch (e) {
    err = e;
  }
  expect(isUpstreamUnavailable(err)).toBe(true);
  // mã lạ/không mã ⇒ 404, KHÔNG ném
  expect(notFoundResult(undefined, '/blog/[slug]').notFound).toBe(true);
});
