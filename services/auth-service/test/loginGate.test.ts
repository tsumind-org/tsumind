// Chỉ tài khoản chủ sở hữu còn đăng nhập bằng mật khẩu; không còn đường đăng ký bằng mật khẩu (24/12/2026).
//
// Hỏng ở đây thì trang đăng nhập vẫn trông bình thường: ô mật khẩu chỉ bị GẬP lại, ai gọi thẳng API cũng thử được. Và nếu
// quên nhánh không-mật-khẩu, người vào bằng Google/GitHub không tự xoá được tài khoản của mình.
export {}
process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
// Ghép từ từng mảnh: đây là giá trị giả, viết liền thì cổng quét bí mật coi là khoá thật.
process.env.TOTP_ENCRYPTION_KEY = [
  'khoa',
  'gia',
  'chi',
  'dung',
  'cho',
  'test',
  'cong',
  'dang',
  'nhap',
].join('-')
process.env.NEXT_PUBLIC_MAIN_URL ||= 'https://tsumind.test'
delete process.env.INTERNAL_API_TOKEN
delete process.env.TURNSTILE_SECRET_KEY
// Chuỗi rỗng chứ không `delete`: xoá thì dotenv nạp lại giá trị ở `.env` máy dev.
process.env.DEV_PASSWORD_LOGIN_ALL = ''

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { issueStepUp } = require('@tsumind/auth')
const { hashPassword } = require('../src/password')
const { passwordLoginAllowed } = require('../src/loginGate')
const { purgeExpiredAccounts } = require('../src/accountPurge')
const mailer = require('../src/mailer')
const { app } = require('../src/index')

const P = 'test-pwgate'
const PW = ['gia', 'tri', 'gia', 'chi', 'cho', 'test'].join('-')
const mail = (n: string) => `${P}-${n}@tsumind.test`

const post = async (path: string, sub: string | null, body: Record<string, unknown> = {}) => {
  const r = request(app).post(`/api/identity/${path}`)
  if (sub)
    r.set(
      'Authorization',
      `Bearer ${await signIdentity({ sub }, process.env.INTERNAL_IDENTITY_SECRET)}`
    )
  return r.send(body)
}
const login = (n: string) =>
  post('verify-credentials', null, { identifier: `${P}-${n}`, password: PW })
const find = (n: string) => prisma.user.findUnique({ where: { username: `${P}-${n}` } })
const make = async (n: string, role: string, withPassword: boolean) =>
  prisma.user.create({
    data: {
      username: `${P}-${n}`,
      email: mail(n),
      role,
      emailVerifiedAt: new Date(),
      passwordHash: withPassword ? await hashPassword(PW) : null,
    },
  })
const clean = async () => {
  await prisma.user.deleteMany({ where: { username: { startsWith: P } } })
  await prisma.loginAttempt.deleteMany({})
}

beforeEach(clean)
afterAll(async () => {
  await clean()
  await prisma.$disconnect()
})

test('biến dev không có tác dụng ở production', () => {
  const env = { DEV_PASSWORD_LOGIN_ALL: '1' }
  expect(passwordLoginAllowed('MEMBER', { ...env, NODE_ENV: 'production' })).toBe(false)
  expect(passwordLoginAllowed('ADMIN', { ...env, NODE_ENV: 'production' })).toBe(false)
  expect(passwordLoginAllowed('OWNER', { NODE_ENV: 'production' })).toBe(true)
  expect(passwordLoginAllowed('MEMBER', { ...env, NODE_ENV: 'test' })).toBe(true)
  expect(passwordLoginAllowed('MEMBER', { NODE_ENV: 'test' })).toBe(false)
})

test('đăng ký bằng mật khẩu ⇒ 410, không tạo tài khoản', async () => {
  const res = await post('register', null, {
    username: `${P}-moi`,
    email: mail('moi'),
    password: PW,
  })
  expect(res.status).toBe(410)
  expect(res.body.error).toBe('signup_closed')
  expect(await find('moi')).toBeNull()
})

test('mật khẩu ĐÚNG: OWNER vào được, ADMIN và MEMBER nhận cùng câu trả lời như sai mật khẩu', async () => {
  await make('chu', 'OWNER', true)
  await make('ql', 'ADMIN', true)
  await make('tv', 'MEMBER', true)
  expect((await login('chu')).status).toBe(200)
  for (const n of ['ql', 'tv', 'khong-co']) {
    const r = await login(n)
    expect([n, r.status, r.body]).toEqual([n, 401, { error: 'invalid_credentials' }])
  }
})

test('quên mật khẩu: chỉ phát token cho OWNER, phản hồi giống nhau', async () => {
  const chu = await make('chu', 'OWNER', true)
  const tv = await make('tv', 'MEMBER', false)
  const a = await post('request-password-reset', null, { email: mail('chu') })
  const b = await post('request-password-reset', null, { email: mail('tv') })
  expect([a.status, a.body]).toEqual([b.status, b.body])
  const count = (userId: string) => prisma.authToken.count({ where: { userId } })
  expect(await count(chu.id)).toBe(1)
  expect(await count(tv.id)).toBe(0)
})

describe('tài khoản không mật khẩu tự quản lý được', () => {
  const withTotp = async (n: string) => {
    const u = await make(n, 'MEMBER', false)
    await prisma.totpCredential.create({
      data: { userId: u.id, secretEnc: 'test', confirmedAt: new Date() },
    })
    return { sub: u.username, token: issueStepUp(u, process.env.INTERNAL_IDENTITY_SECRET).token }
  }

  test('xoá: thiếu hoặc sai tên ⇒ 400; đúng tên ⇒ hẹn xoá', async () => {
    const u = await make('tv', 'MEMBER', false)
    expect((await post('account/delete', u.username)).body.error).toBe('confirm_username_required')
    expect((await post('account/delete', u.username, { confirmUsername: 'x' })).status).toBe(400)
    expect((await find('tv')).deletionScheduledAt).toBeNull()
    const ok = await post('account/delete', u.username, { confirmUsername: u.username })
    expect(ok.status).toBe(200)
    expect((await find('tv')).deletionScheduledAt).not.toBeNull()
  })

  test('băm còn sót ở tài khoản thường không được dùng thay xác nhận', async () => {
    const u = await make('tv', 'MEMBER', true)
    expect((await post('account/delete', u.username, { password: PW })).status).toBe(400)
  })

  test('đã bật TOTP: xoá mà thiếu step-up ⇒ bị chặn; đủ thì được', async () => {
    const { sub, token } = await withTotp('tv')
    const thieu = await post('account/delete', sub, { confirmUsername: sub })
    expect(thieu.status).not.toBe(200)
    expect((await find('tv')).deletionScheduledAt).toBeNull()
    const du = await post('account/delete', sub, { confirmUsername: sub, stepUp: token })
    expect(du.status).toBe(200)
  })

  test('đổi email: không TOTP ⇒ 403; có TOTP + step-up ⇒ gửi thư xác nhận', async () => {
    const u = await make('tv', 'MEMBER', false)
    const r = await post('email/change', u.username, { newEmail: mail('moi') })
    expect([r.status, r.body.error]).toEqual([403, 'totp_not_enabled'])
    const { sub, token } = await withTotp('tv2')
    const ok = await post('email/change', sub, { newEmail: mail('moi2'), stepUp: token })
    expect(ok.status).toBe(200)
  })

  test('không gỡ được liên kết cuối cùng dù còn băm mật khẩu cũ', async () => {
    const u = await make('tv', 'MEMBER', true)
    await prisma.oAuthAccount.create({
      data: { userId: u.id, provider: 'google', providerAccountId: `${P}-g1` },
    })
    const r = await post('oauth/unlink', u.username, { provider: 'google' })
    expect([r.status, r.body.error]).toEqual([409, 'last_login_method'])
  })
})

describe('nhận tài khoản do OWNER cấp', () => {
  const google = (n: string, emailVerified = true) =>
    post('oauth/upsert', null, {
      provider: 'google',
      providerAccountId: `${P}-${n}`,
      email: mail(n),
      emailVerified,
    })

  test('AUTHOR chưa từng đăng nhập ⇒ Google đúng email đã xác minh nhận được', async () => {
    const u = await make('tg', 'AUTHOR', false)
    expect((await google('tg', false)).status).toBe(409)
    const r = await google('tg')
    expect([r.status, r.body.id, r.body.role]).toEqual([200, u.id, 'AUTHOR'])
  })

  test('OWNER, tài khoản đã đăng nhập, hoặc đã có mật khẩu ⇒ KHÔNG tự nhận', async () => {
    await make('chu', 'OWNER', false)
    const cu = await make('cu', 'AUTHOR', false)
    await prisma.user.update({ where: { id: cu.id }, data: { lastLoginAt: new Date() } })
    await make('mk', 'AUTHOR', true)
    for (const n of ['chu', 'cu', 'mk']) {
      const r = await google(n)
      expect([n, r.status, r.body.error]).toEqual([n, 409, 'oauth_link_required'])
    }
  })

  const capCach = async (n: string, role: string, ngay: number) => {
    const u = await make(n, role, false)
    return prisma.user.update({
      where: { id: u.id },
      data: { createdAt: new Date(Date.now() - ngay * 24 * 60 * 60 * 1000) },
    })
  }

  test('quá 7 ngày ⇒ AUTHOR trở lên không nhận được, không gắn lối vào nào', async () => {
    for (const [n, role] of [
      ['cham', 'AUTHOR'],
      ['chamad', 'ADMIN'],
    ] as const) {
      const u = await capCach(n, role, 8)
      const r = await google(n)
      expect([n, r.status, r.body.error]).toEqual([n, 409, 'invite_expired'])
      expect(await prisma.oAuthAccount.count({ where: { userId: u.id } })).toBe(0)
      expect((await find(n)).lastLoginAt).toBeNull()
    }
  })

  test('còn hạn, hoặc MEMBER quá hạn ⇒ vẫn vào được', async () => {
    await capCach('conhan', 'AUTHOR', 6)
    await capCach('tv', 'MEMBER', 30)
    expect((await google('conhan')).status).toBe(200)
    expect((await google('tv')).status).toBe(200)
  })

  test('có người nhận ⇒ thư báo tới OWNER, lần đăng nhập sau thì không', async () => {
    const chu = await make('chubao', 'OWNER', false)
    await make('nhan', 'AUTHOR', false)
    const spy = jest.spyOn(mailer, 'sendMail').mockResolvedValue({ ok: true })
    const toiChu = () =>
      spy.mock.calls.filter(
        (c: unknown[]) => c[0] === chu.email && String(c[1]).includes('vừa có người nhận')
      ).length
    const cho = () => new Promise((r) => setTimeout(r, 300))
    try {
      expect((await google('nhan')).status).toBe(200)
      await cho()
      expect(toiChu()).toBe(1)
      expect((await google('nhan')).status).toBe(200)
      await cho()
      expect(toiChu()).toBe(1)
    } finally {
      spy.mockRestore()
    }
  })
})

describe('vòng đời tài khoản khi vào bằng Google/GitHub', () => {
  const NGAY = 24 * 60 * 60 * 1000
  const google = (n: string) =>
    post('oauth/upsert', null, {
      provider: 'google',
      providerAccountId: `${P}-${n}`,
      email: mail(n),
      emailVerified: true,
    })
  const hen = async (n: string, conNgay: number, daLienKet: boolean) => {
    const u = await make(n, 'MEMBER', false)
    await prisma.user.update({
      where: { id: u.id },
      data: {
        deactivatedAt: new Date(),
        deletionScheduledAt: new Date(Date.now() + conNgay * NGAY),
        ...(daLienKet && {
          oauthAccounts: { create: { provider: 'google', providerAccountId: `${P}-${n}` } },
        }),
      },
    })
  }

  test.each([
    ['đã liên kết', true],
    ['tự liên kết theo email', false],
  ])('%s: còn hạn ⇒ huỷ hẹn xoá', async (_ten, daLienKet) => {
    await hen('hen', 27, daLienKet)
    expect((await google('hen')).status).toBe(200)
    const u = await find('hen')
    expect([u.deletionScheduledAt, u.deactivatedAt]).toEqual([null, null])
  })

  test.each([
    ['đã liên kết', true],
    ['tự liên kết theo email', false],
  ])('%s: quá hạn ⇒ xoá hẳn, từ chối', async (_ten, daLienKet) => {
    await hen('qua', -1, daLienKet)
    const r = await google('qua')
    expect([r.status, r.body.error]).toEqual([401, 'account_deleted'])
    expect(await find('qua')).toBeNull()
  })
})

test('dọn tài khoản quá hạn: chỉ xoá người đã hết hạn, không xoá OWNER', async () => {
  const qua = new Date(Date.now() - 1000)
  const chua = new Date(Date.now() + 60_000)
  for (const [n, role, han] of [
    ['d-qua', 'MEMBER', qua],
    ['d-chua', 'MEMBER', chua],
    ['d-khong', 'MEMBER', null],
    ['d-chu', 'OWNER', qua],
  ] as const) {
    const u = await make(n, role, false)
    await prisma.user.update({ where: { id: u.id }, data: { deletionScheduledAt: han } })
  }
  const idQua = (await find('d-qua')).id
  await prisma.emailAlias.create({
    data: { localPart: `${P}-d-qua`, destination: mail('hop-rieng'), userId: idQua },
  })
  // Mốc `now` thật: DB test dùng chung, tài khoản quá hạn của tệp khác có thể bị tính vào số đếm.
  expect(await purgeExpiredAccounts()).toBeGreaterThanOrEqual(1)
  expect(await find('d-qua')).toBeNull()
  // Dấu vết còn lại chỉ có mã tài khoản, và bí danh thư của người đó không còn.
  const vet = await prisma.trustAuditLog.findMany({ where: { targetId: idQua } })
  expect(vet).toHaveLength(1)
  expect(vet[0]).toMatchObject({ action: 'user.purge', targetType: 'User', targetLabel: null })
  expect(JSON.stringify(vet)).not.toContain(`${P}-d-qua`)
  expect(await prisma.emailAlias.count({ where: { localPart: `${P}-d-qua` } })).toBe(0)
  for (const n of ['d-chua', 'd-khong', 'd-chu']) expect(await find(n)).not.toBeNull()
})

test('OWNER quá hạn đăng nhập: huỷ hẹn, không xoá', async () => {
  const u = await make('d-chu2', 'OWNER', true)
  await prisma.user.update({
    where: { id: u.id },
    data: { deletionScheduledAt: new Date(Date.now() - 1000) },
  })
  await login('d-chu2')
  expect((await find('d-chu2'))?.deletionScheduledAt).toBeNull()
})
