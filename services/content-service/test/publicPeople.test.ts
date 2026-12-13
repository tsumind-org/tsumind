// Phase TEAM: `/api/people` chỉ trả hồ sơ ĐÃ BẬT và ĐỦ ĐIỀU KIỆN, và KHÔNG BAO GIỜ trả email/vai trò/id.
// Hồ sơ tắt, tài khoản ngưng hoạt động, MEMBER chưa liên kết GitHub ⇒ 404 (không lộ sự tồn tại tài khoản).
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
delete process.env.INTERNAL_API_TOKEN

// Đánh dấu MODULE (tránh TS2451 trùng tên với test khác - chỉ lộ ở CI build sạch).
export {}

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { app } = require('../src/index')

const P = 'test-people-'
const mk = (name: string, data: Record<string, unknown>) =>
  prisma.user.create({
    data: { username: `${P}${name}`, email: `${P}${name}@tsumind.local`, ...data },
  })

const clean = () => prisma.user.deleteMany({ where: { username: { startsWith: P } } })

beforeEach(async () => {
  await clean()
  await mk('bat-author', {
    role: 'AUTHOR',
    profilePublic: true,
    displayName: 'Tác giả',
    bio: 'Xin chào',
  })
  await mk('tat', { role: 'AUTHOR', profilePublic: false })
  await mk('member-khong-gh', { role: 'MEMBER', profilePublic: true })
  await mk('ngung', { role: 'AUTHOR', profilePublic: true, deactivatedAt: new Date() })
  await mk('tam-khoa', { role: 'AUTHOR', profilePublic: true, suspendedAt: new Date() })
  await mk('cho-xoa', { role: 'AUTHOR', profilePublic: true, deletionScheduledAt: new Date() })
  await mk('member-co-gh', {
    role: 'MEMBER',
    profilePublic: true,
    oauthAccounts: {
      create: { provider: 'github', providerAccountId: `${P}gh2`, handle: 'ai-do' },
    },
  })
  await mk('github', {
    role: 'AUTHOR',
    profilePublic: true,
    profileWebsite: 'https://x.vn',
    oauthAccounts: { create: { provider: 'github', providerAccountId: `${P}gh`, handle: 'octo' } },
  })
})
afterAll(async () => {
  await clean()
})

test('danh sách chỉ có hồ sơ bật + đủ điều kiện, không lộ trường riêng', async () => {
  const res = await request(app).get('/api/people?limit=100')
  expect(res.status).toBe(200)
  const names = res.body
    .map((p: { username: string }) => p.username)
    .filter((u: string) => u.startsWith(P))
  expect(names.sort()).toEqual([`${P}bat-author`, `${P}github`])
  for (const p of res.body) {
    expect(Object.keys(p).sort()).toEqual(
      ['avatarUrl', 'bio', 'displayName', 'github', 'username', 'website'].sort()
    )
  }
})

test.each([
  'tat',
  'member-khong-gh',
  'member-co-gh',
  'ngung',
  'tam-khoa',
  'cho-xoa',
  'khong-ton-tai',
])('hồ sơ %s ⇒ 404', async (n) => {
  const res = await request(app).get(`/api/people/${P}${n}`)
  expect(res.status).toBe(404)
})

test('hồ sơ GitHub hiện handle đã xác minh + website', async () => {
  const res = await request(app).get(`/api/people/${P}github`)
  expect(res.status).toBe(200)
  expect(res.body).toMatchObject({ github: 'octo', website: 'https://x.vn' })
})
