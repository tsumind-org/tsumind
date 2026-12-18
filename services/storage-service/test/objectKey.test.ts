// Khoá object S3 phải do SERVICE cấp, không phải do người gọi chọn.
//
// Trước đợt này, `POST /api/presign` dùng nguyên `key` trong thân request và
// `POST /api/upload` dùng nguyên header `x-filename`. Bất kỳ ai đăng nhập được
// cũng ký được URL ghi đè lên object của người khác.
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
delete process.env.INTERNAL_API_TOKEN

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { app } = require('../src/index')

const { signIdentity } = require('@tsumind/identity-token')

/** Header Authorization như BFF sẽ gửi - thay cho header `x-dev-user` đã gỡ. */
const asUser = async (sub: string) => ({
  Authorization: `Bearer ${await signIdentity({ sub }, process.env.INTERNAL_IDENTITY_SECRET)}`,
})

const USER = 'test-key-member'

beforeAll(async () => {
  await prisma.user.upsert({
    where: { username: USER },
    update: { role: 'MEMBER' },
    create: { username: USER, email: `${USER}@tsumind.local`, displayName: USER, role: 'MEMBER' },
  })
})

afterAll(async () => {
  await prisma.user.deleteMany({ where: { username: USER } })
  await prisma.$disconnect()
})

const presign = async (body: Record<string, unknown>) =>
  request(app)
    .post('/api/presign')
    .set(await asUser(USER))
    .send(body)

describe('storage-service: khoá object không do client quyết định', () => {
  test('bỏ qua `key`/`fileName` client gửi - không ghi đè được object có sẵn', async () => {
    const res = await presign({
      key: 'anh-dai-dien-cua-nguoi-khac.png',
      fileName: '../../etc/passwd',
      contentType: 'image/png',
      size: 10,
    })
    expect(res.status).toBe(200)
    expect(res.body.key).toMatch(/^posts\/[^/]+\/\d{4}\/[0-9a-f]{24}\.png$/)
    expect(res.body.key).not.toContain('..')
  })

  test('hai lần ký cho hai khoá khác nhau', async () => {
    const a = await presign({ contentType: 'image/webp', size: 10 })
    const b = await presign({ contentType: 'image/webp', size: 10 })
    expect(a.body.key).not.toBe(b.body.key)
  })

  test('đuôi lấy từ loại đã duyệt, không từ client', async () => {
    const res = await presign({ contentType: 'image/jpeg', fileName: 'x.html', size: 10 })
    expect(res.body.key.endsWith('.jpg')).toBe(true)
  })
})

export {}
