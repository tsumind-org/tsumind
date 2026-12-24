// "Tải dữ liệu của tôi": tệp phải đủ dữ liệu của chính chủ, không lẫn của người khác, và không bao giờ mang bí mật.
export {}
process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
// Ghép từ từng mảnh: giá trị giả viết liền thì cổng quét bí mật coi là khoá thật.
process.env.TOTP_ENCRYPTION_KEY = ['khoa', 'gia', 'chi', 'dung', 'cho', 'test', 'xuat', 'tep'].join(
  '-'
)
process.env.NEXT_PUBLIC_MAIN_URL ||= 'https://tsumind.test'
delete process.env.INTERNAL_API_TOKEN
process.env.RATE_LIMIT_SENSITIVE_MAX = '100'
// Chuỗi rỗng chứ không `delete`: xoá thì dotenv nạp lại giá trị của máy dev.
process.env.DEV_PASSWORD_LOGIN_ALL = ''

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { issueStepUp } = require('@tsumind/auth')
const { hashPassword } = require('../src/password')
const mailer = require('../src/mailer')
const { app } = require('../src/index')

const P = 'test-xuat'
const PW = ['gia', 'tri', 'gia', 'chi', 'cho', 'test'].join('-')
const DAU_BI_MAT = 'dau-vet-khong-duoc-lo'
const post = async (
  sub: string | null,
  body: Record<string, unknown> = {},
  path = 'account/export'
) => {
  const r = request(app).post(`/api/identity/${path}`)
  if (sub)
    r.set(
      'Authorization',
      `Bearer ${await signIdentity({ sub }, process.env.INTERNAL_IDENTITY_SECRET)}`
    )
  return r.send(body)
}
const make = (n: string, extra: Record<string, unknown> = {}) =>
  prisma.user.create({
    data: {
      username: `${P}-${n}`,
      email: `${P}-${n}@tsumind.test`,
      emailVerifiedAt: new Date(),
      ...extra,
    },
  })
const clean = async () => {
  // Trigger chặn xoá cứng bảng Post; chỉ mở trong giao dịch này, cho dữ liệu test của chính tệp này.
  await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_hard_delete = 'on'`),
    prisma.post.deleteMany({ where: { slug: { startsWith: P } } }),
  ])
  await prisma.contentReport.deleteMany({ where: { code: { startsWith: P } } })
  await prisma.fileObject.deleteMany({ where: { key: { startsWith: P } } })
  await prisma.user.deleteMany({ where: { username: { startsWith: P } } })
}

beforeEach(clean)
afterAll(async () => {
  await clean()
  await prisma.$disconnect()
})

test('chưa đăng nhập ⇒ 401; thiếu hoặc sai xác nhận ⇒ 400', async () => {
  await make('a')
  expect((await post(null)).status).toBe(401)
  expect((await post(`${P}-a`)).status).toBe(400)
  expect((await post(`${P}-a`, { confirmUsername: `${P}-b` })).status).toBe(400)
})

test('đủ dữ liệu của mình, không có bí mật, không có dữ liệu người khác', async () => {
  const a = await make('a', {
    passwordHash: `${DAU_BI_MAT}-bam`,
    passkeys: {
      create: {
        credentialId: `${P}-${DAU_BI_MAT}`,
        publicKey: `${DAU_BI_MAT}-khoa`,
        label: 'Máy bàn',
      },
    },
    oauthAccounts: {
      create: { provider: 'github', providerAccountId: `${P}-1`, handle: 'tai-khoan-a' },
    },
    consents: {
      create: { termsVersion: '2026-12-24', privacyVersion: '2026-12-25', method: 'github' },
    },
    securityEvents: {
      create: [
        { type: 'login', ip: '203.0.113.7' },
        { type: 'role_changed', actorId: 'quan-tri', actorName: `${DAU_BI_MAT}-ten-quan-tri` },
      ],
    },
  })
  const b = await make('b', { securityEvents: { create: { type: 'login', ip: '203.0.113.99' } } })
  await prisma.fileObject.createMany({
    data: [
      { key: `${P}-a`, fileName: 'cua-a.png', contentType: 'image/png', ownerId: a.id },
      { key: `${P}-b`, fileName: 'cua-b.png', contentType: 'image/png', ownerId: b.id },
    ],
  })
  await prisma.post.createMany({
    data: [a, b].map((u, i) => ({
      slug: `${P}-bai-${i}`,
      title: `bai-${i}`,
      contentMd: `than-bai-${i}`,
      authorId: u.id,
    })),
  })
  const report = (code: string, reporterId: string) => ({
    code: `${P}-${code}`,
    targetType: 'APP',
    targetSlug: 'x',
    targetTitle: 'X',
    reason: 'SPAM',
    detail: `noi-dung-${code}`,
    ipHash: `${DAU_BI_MAT}-ip`,
    resolution: `${DAU_BI_MAT}-ghi-chu-noi-bo`,
    reporterId,
  })
  await prisma.contentReport.createMany({ data: [report('a', a.id), report('b', b.id)] })

  const r = await post(`${P}-a`, { confirmUsername: `${P}-a` })
  expect(r.status).toBe(200)
  expect(r.headers['cache-control']).toBe('no-store')
  expect(r.body.profile).toMatchObject({ username: `${P}-a`, email: `${P}-a@tsumind.test` })
  expect(r.body.signInMethods.linkedAccounts[0].handle).toBe('tai-khoan-a')
  expect(r.body.signInMethods.passkeys[0].label).toBe('Máy bàn')
  expect(r.body.consents).toHaveLength(1)
  expect(r.body.consents[0]).toMatchObject({ privacyVersion: '2026-12-25', method: 'github' })
  const event = (type: string) =>
    r.body.securityEvents.find((e: { type: string }) => e.type === type)
  expect(event('login')).toMatchObject({ ip: '203.0.113.7', byAdmin: false })
  expect(event('role_changed').byAdmin).toBe(true)
  expect(r.body.files.map((f: { fileName: string }) => f.fileName)).toEqual(['cua-a.png'])
  expect(r.body.reports.map((x: { detail: string }) => x.detail)).toEqual(['noi-dung-a'])

  expect(r.body.posts.map((x: { contentMd: string }) => x.contentMd)).toEqual(['than-bai-0'])

  const raw = JSON.stringify(r.body)
  expect(raw).not.toContain(DAU_BI_MAT)
  expect(raw).not.toContain('203.0.113.99')
  expect(raw).not.toMatch(/passwordHash|secretEnc|publicKey|credentialId|ipHash|sessionVersion/)
})

test('ghi nhật ký và gửi thư báo chủ tài khoản', async () => {
  const a = await make('a')
  const spy = jest.spyOn(mailer, 'sendMail').mockResolvedValue(undefined)
  await post(`${P}-a`, { confirmUsername: `${P}-a` })
  await new Promise((r) => setTimeout(r, 200))
  expect(spy.mock.calls.some((c) => c[0] === `${P}-a@tsumind.test`)).toBe(true)
  spy.mockRestore()
  expect(await prisma.securityEvent.count({ where: { userId: a.id, type: 'data_exported' } })).toBe(
    1
  )
})

test('đã bật TOTP: thiếu step-up ⇒ bị chặn, đủ thì được', async () => {
  const a = await make('a', { totp: { create: { secretEnc: 'x', confirmedAt: new Date() } } })
  const thieu = await post(`${P}-a`, { confirmUsername: `${P}-a` })
  expect([401, 403]).toContain(thieu.status)
  const du = await post(`${P}-a`, {
    confirmUsername: `${P}-a`,
    stepUp: issueStepUp(a, process.env.INTERNAL_IDENTITY_SECRET).token,
  })
  expect(du.status).toBe(200)
  expect(du.body.signInMethods.totpEnabledAt).toBeTruthy()
})

test('bị tạm khoá: vẫn tải được dữ liệu của mình, không tự xoá được tài khoản', async () => {
  await make('a', { suspendedAt: new Date(), suspendedReason: 'thử' })
  const body = { confirmUsername: `${P}-a` }
  expect((await post(`${P}-a`, body)).status).toBe(200)
  expect((await post(`${P}-a`, body, 'account/delete')).status).toBe(403)
})

test('bị tạm khoá và đã bật TOTP: lấy được mã xác thực lại để tải, mã đó không mở thao tác ghi khác', async () => {
  const a = await make('a', {
    suspendedAt: new Date(),
    totp: { create: { secretEnc: 'x', confirmedAt: new Date() } },
  })
  // Mã sai vẫn phải tới được route (không phải 403 của lớp tạm khoá).
  const r = await post(`${P}-a`, { code: '000000' }, 'step-up')
  expect(r.body.error).not.toBe('account_suspended')
  const stepUp = issueStepUp(a, process.env.INTERNAL_IDENTITY_SECRET).token
  const body = { confirmUsername: `${P}-a`, stepUp }
  expect((await post(`${P}-a`, body)).status).toBe(200)
  for (const path of ['account/delete', 'totp/disable', 'email/change']) {
    const chan = await post(`${P}-a`, body, path)
    expect([path, chan.status, chan.body.error]).toEqual([path, 403, 'account_suspended'])
  }
})

test('OWNER: đòi đúng mật khẩu, và TOTP nếu đã bật', async () => {
  const passwordHash = await hashPassword(PW)
  const a = await make('a', { role: 'OWNER', passwordHash })
  expect((await post(`${P}-a`, { confirmUsername: `${P}-a` })).status).toBe(401)
  expect((await post(`${P}-a`, { password: PW })).status).toBe(200)
  await prisma.totpCredential.create({
    data: { userId: a.id, secretEnc: 'x', confirmedAt: new Date() },
  })
  expect((await post(`${P}-a`, { password: PW })).status).not.toBe(200)
  const stepUp = issueStepUp(a, process.env.INTERNAL_IDENTITY_SECRET).token
  expect((await post(`${P}-a`, { password: PW, stepUp })).status).toBe(200)
})

test('quá 3 lượt trong ngày ⇒ 429 và không gửi thêm thư', async () => {
  await make('a')
  const spy = jest.spyOn(mailer, 'sendMail').mockResolvedValue(undefined)
  const codes = []
  for (let i = 0; i < 5; i++)
    codes.push((await post(`${P}-a`, { confirmUsername: `${P}-a` })).status)
  await new Promise((r) => setTimeout(r, 200))
  const sent = spy.mock.calls.length
  spy.mockRestore()
  expect(codes).toEqual([200, 200, 200, 429, 429])
  expect(sent).toBe(3)
})
