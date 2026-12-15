// Tên đăng nhập đã bỏ (`tsudev`, đổi thành `tsumind` 15/12/2026) không bao giờ sống lại.
//
// Hỏng ở đây thì site vẫn chạy bình thường: cookie phiên cũ mang tên `tsudev` đi qua `resolveUser` (upsert) sẽ lặng lẽ
// tạo một tài khoản ma, hoặc người lạ đăng ký đúng tên cũ của chủ dự án.
export {}
process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
delete process.env.INTERNAL_API_TOKEN
delete process.env.TURNSTILE_SECRET_KEY

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { isRetiredUsername, resolveUser } = require('@tsumind/auth')
const { app } = require('../src/index')

const EMAIL = 'test-ten-da-bo@tsumind.test'
// Giá trị giả, chỉ để qua chính sách độ dài.
const PW = ['gia', 'tri', 'gia', 'chi', 'cho', 'test'].join('-')
const countOld = () =>
  prisma.user.count({ where: { OR: [{ username: 'tsudev' }, { email: EMAIL }] } })

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { email: EMAIL } })
})
afterAll(() => prisma.$disconnect())

test('nhận ra tên đã bỏ, không phân biệt hoa thường; tên mới vẫn dùng được', () => {
  expect(isRetiredUsername('tsudev')).toBe(true)
  expect(isRetiredUsername(' TsuDEV ')).toBe(true)
  expect(isRetiredUsername('tsumind')).toBe(false)
})

test('phiên cũ mang tên đã bỏ: bị từ chối, KHÔNG sinh tài khoản ma', async () => {
  const before = await countOld()
  expect(await resolveUser({ user: { sub: 'tsudev', preferred_username: 'tsudev' } })).toBeNull()
  expect(await countOld()).toBe(before)
})

test('không đăng ký lại được tên đã bỏ', async () => {
  const before = await countOld()
  const res = await request(app)
    .post('/api/identity/register')
    .send({ username: 'TsuDEV', email: EMAIL, password: PW })
  expect(res.status).toBe(409)
  expect(res.body.error).toBe('username_taken')
  expect(await countOld()).toBe(before)
})

test('đăng ký bằng GitHub/Google không sinh ra tên đã bỏ từ phần đầu email', async () => {
  const stamp = Date.now()
  const email = `tsudev@oauth-${stamp}.test`
  const res = await request(app)
    .post('/api/identity/oauth/upsert')
    .send({
      provider: 'google',
      providerAccountId: `goo-ten-cu-${stamp}`,
      email,
      name: 'Nguoi La',
      emailVerified: true,
    })
  const made = await prisma.user.findUnique({ where: { email } })
  await prisma.user.deleteMany({ where: { email } })
  expect(res.status).toBe(200)
  expect(made.username).toMatch(/^tsudev\d+$/)
})
