// Bằng chứng đồng ý và hạn lưu nhật ký quản trị (NĐ 356/2025 Điều 6, AUTH_AND_ACCOUNT 9.2 + 13.4).
export {}
process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
process.env.NEXT_PUBLIC_MAIN_URL ||= 'https://tsumind.test'
delete process.env.INTERNAL_API_TOKEN

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { app } = require('../src/index')
const { purgeOldAdminAudit } = require('../src/accountPurge')
const { parseConsent } = require('../src/consent')

const U = 'test-dong-y'
const TARGET = 'test-dong-y-nhat-ky'
const DAY = 24 * 60 * 60 * 1000
const V = { termsVersion: '2026-12-24', privacyVersion: '2026-12-25', method: 'google' }
let userId = ''

const post = async (body: unknown, sub: string | null = U) => {
  const r = request(app).post('/api/identity/consent')
  if (sub) {
    const t = await signIdentity({ sub }, process.env.INTERNAL_IDENTITY_SECRET as string, 'main')
    r.set('Authorization', `Bearer ${t}`)
  }
  return r.send(body)
}
const clean = () =>
  prisma.$transaction([
    prisma.$executeRaw`SET LOCAL tsudev.allow_audit_purge = 'on'`,
    prisma.trustAuditLog.deleteMany({ where: { targetId: TARGET } }),
    prisma.user.deleteMany({ where: { username: U } }),
  ])

beforeAll(async () => {
  await clean()
  userId = (await prisma.user.create({ data: { username: U, email: `${U}@tsumind.test` } })).id
})
afterAll(async () => {
  await clean()
  await prisma.$disconnect()
})

describe('bằng chứng đồng ý', () => {
  test('chưa đăng nhập ⇒ 401', async () => {
    expect((await post(V, null)).status).toBe(401)
  })

  test.each([
    [{}],
    [{ ...V, method: 'khac' }],
    [{ ...V, termsVersion: '24/12/2026' }],
    [{ ...V, privacyVersion: '2026-02-30' }],
    [{ ...V, privacyVersion: '2999-01-01' }],
  ])('dữ liệu sai %j ⇒ 400', async (body) => {
    expect((await post(body)).status).toBe(400)
  })

  test('nới một ngày cho giờ Việt Nam, không hơn', () => {
    const now = Date.parse('2026-12-24T18:00:00Z')
    expect(parseConsent(V, now)).not.toBeNull()
    expect(parseConsent({ ...V, privacyVersion: '2026-12-26' }, now)).toBeNull()
  })

  test('mỗi phiên bản một dòng, giữ lượt đầu; văn bản đổi thì thêm dòng', async () => {
    const cu = { ...V, privacyVersion: '2026-11-05' }
    expect((await post(cu)).status).toBe(200)
    expect((await post({ ...cu, method: 'passkey' })).status).toBe(200)
    expect((await post({ ...V, termsVersion: '2026-11-05' })).status).toBe(200)
    const rows = await prisma.userConsent.findMany({
      where: { userId },
      orderBy: { privacyVersion: 'asc' },
    })
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ privacyVersion: '2026-11-05', method: 'google' })
    expect(Math.abs(Date.now() - rows[0].createdAt.getTime())).toBeLessThan(60_000)
  })

  test('không sửa được ở cấp database', async () => {
    await expect(
      prisma.userConsent.updateMany({ where: { userId }, data: { method: 'qr' } })
    ).rejects.toThrow(/UPDATE bị chặn/)
  })

  test('xoá tài khoản thì bằng chứng mất theo', async () => {
    const u = await prisma.user.create({
      data: { username: `${U}-xoa`, email: `${U}-xoa@tsumind.test`, consents: { create: V } },
    })
    await prisma.user.delete({ where: { id: u.id } })
    expect(await prisma.userConsent.count({ where: { userId: u.id } })).toBe(0)
  })
})

describe('nhật ký quản trị giữ 24 tháng', () => {
  // Trigger tự đặt createdAt lúc INSERT và chặn UPDATE: lùi ngày bằng cờ dành cho dữ liệu test.
  const aged = async (days: number) => {
    const { id } = await prisma.trustAuditLog.create({
      data: { actorId: 'x', actorName: 'x', action: 'x', targetType: 'Test', targetId: TARGET },
    })
    await prisma.$transaction([
      prisma.$executeRaw`SET LOCAL tsudev.allow_audit_purge = 'on'`,
      prisma.trustAuditLog.update({
        where: { id },
        data: { createdAt: new Date(Date.now() - days * DAY) },
      }),
    ])
    return id
  }

  test('quá hạn thì dọn được, trong hạn thì database chặn xoá', async () => {
    const recent = await aged(729)
    const old = await aged(731)
    expect(await purgeOldAdminAudit()).toBeGreaterThanOrEqual(1)
    expect(await prisma.trustAuditLog.findUnique({ where: { id: old } })).toBeNull()
    expect(await prisma.trustAuditLog.findUnique({ where: { id: recent } })).not.toBeNull()
    await expect(prisma.trustAuditLog.delete({ where: { id: recent } })).rejects.toThrow(
      /DELETE bị chặn/
    )
  })
})
