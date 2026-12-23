// Giữ tệp là MODULE.
export {}

process.env.NODE_ENV = 'test'
process.env.INTERNAL_API_TOKEN = 'token-noi-bo-chi-de-test-khong-phai-bi-mat'
process.env.RATE_LIMIT_SENSITIVE_MAX = '3'
process.env.RATE_LIMIT_IDENTITY_MAX = '1000'

// eslint-disable-next-line @typescript-eslint/no-var-requires
const request = require('supertest')
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { app } = require('../src/index')

const TOKEN = process.env.INTERNAL_API_TOKEN as string

// Tầng nhạy cảm nay đếm trong Postgres (G9) - xô của lượt chạy trước còn đó nếu
// chạy lại trong cùng phút. Dọn để test không phụ thuộc lượt trước.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { prisma } = require('@tsumind/db')
beforeAll(() => prisma.rateLimitBucket.deleteMany({}))
afterAll(() => prisma.$disconnect())

/**
 * Hai việc canh ở đây, cả hai từng HỞ trước 06/11/2026:
 *
 * 1. Token nội bộ so thời gian hằng - và vẫn TỪ CHỐI token sai/thiếu (đổi phép so
 *    mà lỡ tay làm nó luôn đúng là mở toang /api ra Internet).
 * 2. Route dò được bằng cách thử nhiều lần (mã 6 số, mật khẩu hiện tại…) có giới
 *    hạn tần suất THEO KHOÁ: trước đây chỉ đăng nhập có throttle.
 */
describe('cổng token nội bộ', () => {
  test('thiếu token ⇒ 401', async () => {
    const res = await request(app).post('/api/identity/register').send({})
    expect(res.status).toBe(401)
  })
  test('token sai (cùng độ dài) ⇒ 401', async () => {
    const res = await request(app)
      .post('/api/identity/register')
      .set('x-internal-token', TOKEN.replace(/.$/, 'X'))
      .send({})
    expect(res.status).toBe(401)
  })
  test('token sai (khác độ dài) ⇒ 401, không ném lỗi', async () => {
    const res = await request(app)
      .post('/api/identity/register')
      .set('x-internal-token', 'ngan')
      .send({})
    expect(res.status).toBe(401)
  })
})

describe('giới hạn tần suất route nhạy cảm', () => {
  test('quá ngưỡng ⇒ 429 kèm Retry-After, theo từng IP do BFF đặt', async () => {
    const goi = (ip: string) =>
      request(app)
        .post('/api/identity/reset-password')
        .set('x-internal-token', TOKEN)
        .set('x-forwarded-for', ip)
        .send({})

    for (let i = 0; i < 3; i++) expect((await goi('198.51.100.7')).status).not.toBe(429)
    const chan = await goi('198.51.100.7')
    expect(chan.status).toBe(429)
    expect(Number(chan.headers['retry-after'])).toBeGreaterThan(0)

    // IP khác là xô khác - không khoá lây sang người dùng khác.
    expect((await goi('198.51.100.8')).status).not.toBe(429)
  })
})

describe('mọi route kiểm mật khẩu hoặc mã đều nằm trong tầng nhạy cảm', () => {
  // `account/deactivate` và `account/delete` từng kiểm mật khẩu mà bị bỏ sót khỏi SENSITIVE: chỉ còn mức chung
  // 120 lượt/phút, và sai ở đó không tính vào khoá tài khoản như lúc đăng nhập (vá 23/12/2026).
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const src: string = require('fs').readFileSync(
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require('path').join(__dirname, '../src/index.ts'),
    'utf8'
  )
  // Đăng nhập có throttle riêng theo IP và theo tài khoản, không đi qua SENSITIVE.
  const CO_CHAN_RIENG = ['/api/identity/verify-credentials']

  test('quét nguồn: không route nào bị bỏ sót', () => {
    const khoi = src.slice(src.indexOf('const SENSITIVE = ['))
    const sensitive: string[] =
      khoi.slice(0, khoi.indexOf('\n]')).match(/\/api\/identity\/[\w/-]+/g) ?? []
    const route = src
      .split(/\napp\.post\(/)
      .slice(1)
      .map((k) => ({ path: /^\s*'([^']+)'/.exec(k)?.[1] ?? '', than: k.split(/\n\)\n/)[0] ?? '' }))
      .filter((r) => /\b(verifyPassword|verifyTotp|reauthReversible|reauthStrong)\(/.test(r.than))
      .map((r) => r.path)

    // Chặn phép quét rỗng: đổi cách viết route làm regex trượt thì test phải đỏ, không xanh giả.
    expect(route).toContain('/api/identity/account/delete')
    expect(route.length).toBeGreaterThanOrEqual(6)
    expect(route.filter((r) => !sensitive.includes(r) && !CO_CHAN_RIENG.includes(r))).toEqual([])
  })

  test.each(['deactivate', 'delete'])('account/%s quá ngưỡng ⇒ 429', async (viec) => {
    const goi = () =>
      request(app)
        .post(`/api/identity/account/${viec}`)
        .set('x-internal-token', TOKEN)
        .set('x-forwarded-for', viec === 'delete' ? '198.51.100.21' : '198.51.100.20')
        .send({ password: 'sai' })
    for (let i = 0; i < 3; i++) expect((await goi()).status).not.toBe(429)
    expect((await goi()).status).toBe(429)
  })
})
