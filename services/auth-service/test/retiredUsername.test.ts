// Tên đăng nhập đã bỏ (đổi thành `tsumind` 15/12/2026) không bao giờ sống lại.
//
// Hỏng ở đây thì site vẫn chạy bình thường: cookie phiên cũ mang tên cũ nhận lại quyền nếu DB
// có dòng mang tên đó, hoặc người lạ đăng ký đúng tên cũ của chủ dự án.
export {}
process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
delete process.env.INTERNAL_API_TOKEN
delete process.env.TURNSTILE_SECRET_KEY

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { isRetiredUsername, lookupUser } = require('@tsumind/auth')
const { app } = require('../src/index')

const TEN_BO = 'tsudev' // TMNC-EXCEPTION: tên đăng nhập đã bỏ
const EMAIL = 'test-ten-da-bo@tsumind.test'
const countOld = () =>
  prisma.user.count({ where: { OR: [{ username: TEN_BO }, { email: EMAIL }] } })

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { email: EMAIL } })
})
afterAll(() => prisma.$disconnect())

test('nhận ra tên đã bỏ, không phân biệt hoa thường; tên mới vẫn dùng được', () => {
  expect(isRetiredUsername(TEN_BO)).toBe(true)
  expect(isRetiredUsername(` ${TEN_BO.toUpperCase()} `)).toBe(true)
  expect(isRetiredUsername('tsumind')).toBe(false)
})

test('phiên cũ mang tên đã bỏ: bị từ chối, KHÔNG sinh tài khoản ma', async () => {
  const before = await countOld()
  const tim = jest
    .spyOn(prisma.user, 'findUnique')
    .mockResolvedValue({ id: 'x', username: TEN_BO, role: 'OWNER', sessionVersion: 0 })
  try {
    // Kể cả khi DB trả về một dòng mang tên cũ, phiên đó vẫn không được nhận.
    expect(await lookupUser({ user: { sub: TEN_BO, preferred_username: TEN_BO } })).toBeNull()
    // Đối chứng: cùng bản giả, tên khác thì tra được - phép chặn đến từ tên đã bỏ.
    expect(await lookupUser({ user: { sub: 'khac', preferred_username: 'khac' } })).not.toBeNull()
  } finally {
    tim.mockRestore()
  }
  expect(await countOld()).toBe(before)
})

test('đăng ký bằng GitHub/Google không sinh ra tên đã bỏ từ phần đầu email', async () => {
  const stamp = Date.now()
  const email = `${TEN_BO}@oauth-${stamp}.test`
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
  expect(made.username).toMatch(new RegExp(`^${TEN_BO}\\d+$`))
})
