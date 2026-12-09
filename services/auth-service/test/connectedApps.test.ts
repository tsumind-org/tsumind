// UX3-a 5.3b: `security/logins` (DB-08) + `security/connected` (ST-06) ở auth-service.
//   - logins: chỉ sự kiện `login` của CHÍNH mình, mới nhất trước, có quốc gia + phương thức.
//   - connected: gộp Grant theo app, bỏ Grant hết hạn, không lộ Grant của người khác.
//   - revoke: xoá MỌI Grant của app + token mang grantId của chúng; không chạm app khác, người
//     khác; không có gì để thu hồi ⇒ 404; clientId rác ⇒ 400; ghi `app_revoked`.
export {}

process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
process.env.RATE_LIMIT_STORE = 'memory'
delete process.env.INTERNAL_API_TOKEN

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { app, RECENT_LOGINS } = require('../src/index')
const { MAX_GRANTS } = require('../src/connectedApps')

const SECRET = process.env.INTERNAL_IDENTITY_SECRET as string
const U1 = 'test-ux3a-conn-1' as const
const U2 = 'test-ux3a-conn-2' as const
const APP_A = 'test-ux3a-app-a'
const APP_B = 'test-ux3a-app-b'
const ids = { [U1]: '', [U2]: '' } as Record<typeof U1 | typeof U2, string>

const authPost = async (path: string, username: string, body: Record<string, unknown> = {}) =>
  request(app)
    .post(`/api/identity/${path}`)
    .set('Authorization', `Bearer ${await signIdentity({ sub: username }, SECRET)}`)
    .send(body)

const nowS = () => Math.floor(Date.now() / 1000)
let seq = 0
async function grant(
  accountId: string,
  clientId: string,
  opts: { iat?: number; expired?: boolean } = {}
) {
  const id = `test-ux3a-grant-${++seq}`
  await prisma.oidcPayload.create({
    data: {
      type: 'Grant',
      id,
      payload: {
        accountId,
        clientId,
        iat: opts.iat ?? nowS(),
        openid: { scope: 'openid profile' },
        kind: 'Grant',
      },
      expiresAt: new Date(Date.now() + (opts.expired ? -60_000 : 3_600_000)),
    },
  })
  // Token sống theo Grant - thu hồi phải kéo nó đi cùng.
  await prisma.oidcPayload.create({
    data: {
      type: 'RefreshToken',
      id: `${id}-rt`,
      grantId: id,
      payload: { accountId, clientId, grantId: id },
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  })
  return id
}

const cleanup = async () => {
  await prisma.oidcPayload.deleteMany({ where: { id: { startsWith: 'test-ux3a-grant-' } } })
  await prisma.oAuthClient.deleteMany({ where: { id: { in: [APP_A, APP_B] } } })
  await prisma.user.deleteMany({ where: { username: { in: [U1, U2] } } })
}

beforeEach(async () => {
  await cleanup()
  for (const u of [U1, U2]) {
    const row = await prisma.user.create({
      data: { username: u, email: `${u}@tsumind.local`, displayName: u },
    })
    ids[u] = row.id
  }
  await prisma.oAuthClient.create({
    data: { id: APP_A, name: 'Ứng dụng A', redirectUris: ['https://a.test/cb'] },
  })
})

afterAll(async () => {
  await cleanup()
  await prisma.$disconnect()
})

describe('security/logins', () => {
  test('chỉ sự kiện login của chính mình, mới nhất trước, có quốc gia + phương thức', async () => {
    const base = Date.now()
    await prisma.securityEvent.createMany({
      data: [
        {
          userId: ids[U1],
          type: 'login',
          ip: '203.0.113.1',
          country: 'VN',
          createdAt: new Date(base - 2000),
        },
        { userId: ids[U1], type: 'login', note: 'passkey', createdAt: new Date(base - 1000) },
        { userId: ids[U1], type: 'password_change', createdAt: new Date(base) },
        { userId: ids[U2], type: 'login', ip: '198.51.100.9', createdAt: new Date(base) },
      ],
    })
    const res = await authPost('security/logins', U1)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(2)
    expect(res.body.data[0]).toMatchObject({ method: 'passkey' })
    expect(res.body.data[1]).toMatchObject({ method: 'password', ip: '203.0.113.1', country: 'VN' })
    expect(JSON.stringify(res.body)).not.toContain('198.51.100.9')
  })

  test(`trần ${RECENT_LOGINS} dòng`, async () => {
    await prisma.securityEvent.createMany({
      data: Array.from({ length: RECENT_LOGINS + 3 }, () => ({ userId: ids[U1], type: 'login' })),
    })
    const res = await authPost('security/logins', U1)
    expect(res.body.data).toHaveLength(RECENT_LOGINS)
  })

  test('không danh tính ⇒ 401', async () => {
    const res = await request(app).post('/api/identity/security/logins').send({})
    expect(res.status).toBe(401)
  })
})

describe('security/connected', () => {
  test('gộp theo app, bỏ Grant hết hạn, không lộ Grant của người khác; app đã gỡ vẫn hiện bằng id', async () => {
    const iat = nowS() - 10
    await grant(ids[U1], APP_A, { iat: iat - 90 })
    await grant(ids[U1], APP_A, { iat })
    await grant(ids[U1], APP_B, { expired: true })
    await grant(ids[U2], APP_B)
    const res = await authPost('security/connected', U1)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0]).toMatchObject({
      clientId: APP_A,
      name: 'Ứng dụng A',
      grants: 2,
      scopes: ['openid', 'profile'],
    })
    expect(new Date(res.body.data[0].lastGrantedAt).getTime()).toBe(iat * 1000)

    // APP_B không có trong bảng client: U2 vẫn thấy để thu hồi được.
    const r2 = await authPost('security/connected', U2)
    expect(r2.body.data).toEqual([expect.objectContaining({ clientId: APP_B, name: APP_B })])
  })
})

describe('security/connected/revoke', () => {
  test('xoá mọi Grant của app + token theo grantId; app khác và người khác còn nguyên; ghi sự kiện', async () => {
    const a1 = await grant(ids[U1], APP_A)
    const a2 = await grant(ids[U1], APP_A)
    const b1 = await grant(ids[U1], APP_B)
    const other = await grant(ids[U2], APP_A)

    const res = await authPost('security/connected/revoke', U1, { clientId: APP_A })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, revoked: 2 })

    const left = await prisma.oidcPayload.findMany({
      where: { id: { startsWith: 'test-ux3a-grant-' } },
      select: { id: true },
    })
    const leftIds = left.map((r: { id: string }) => r.id).sort()
    expect(leftIds).toEqual([b1, `${b1}-rt`, other, `${other}-rt`].sort())
    expect(leftIds).not.toContain(a1)
    expect(leftIds).not.toContain(`${a2}-rt`)

    // logSecurity không chặn response - hỏi lại tới khi nó ghi xong, không chờ một khoảng cứng.
    let ev: { note: string | null } | null = null
    for (let i = 0; i < 50 && !ev; i++) {
      ev = await prisma.securityEvent.findFirst({ where: { userId: ids[U1], type: 'app_revoked' } })
      if (!ev) await new Promise((r) => setTimeout(r, 100))
    }
    expect(ev?.note).toBe(APP_A)
  })

  test('không có gì để thu hồi ⇒ 404 (kể cả Grant của người khác)', async () => {
    await grant(ids[U2], APP_A)
    const res = await authPost('security/connected/revoke', U1, { clientId: APP_A })
    expect(res.status).toBe(404)
    expect(res.body.error).toBe('nothing_to_revoke')
    expect(
      await prisma.oidcPayload.count({ where: { id: { startsWith: 'test-ux3a-grant-' } } })
    ).toBe(2)
  })

  test.each([[undefined], [''], ['a b'], [{ x: 1 }], ['x'.repeat(129)]])(
    'clientId %p ⇒ 400',
    async (clientId) => {
      const res = await authPost('security/connected/revoke', U1, { clientId })
      expect(res.status).toBe(400)
    }
  )

  test(`hơn ${MAX_GRANTS} Grant ⇒ thu hồi HẾT, không dừng ở lô đầu`, async () => {
    const n = MAX_GRANTS + 7
    const exp = new Date(Date.now() + 3_600_000)
    await prisma.oidcPayload.createMany({
      data: Array.from({ length: n }, (_, i) => ({
        type: 'Grant',
        id: `test-ux3a-grant-bulk-${i}`,
        payload: { accountId: ids[U1], clientId: APP_A, iat: nowS(), kind: 'Grant' },
        expiresAt: exp,
      })),
    })
    const res = await authPost('security/connected/revoke', U1, { clientId: APP_A })
    expect(res.status).toBe(200)
    expect(res.body.revoked).toBe(n)
    expect(
      await prisma.oidcPayload.count({ where: { id: { startsWith: 'test-ux3a-grant-bulk-' } } })
    ).toBe(0)
  })
})
