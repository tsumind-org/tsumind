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
// Người đóng góp THẬT từ bản chụp (đổi hằng tuần ⇒ chọn động, không ghi cứng ID).
const ECO: {
  contributors: Record<string, { login: string; repos: string[] }>
} = require('../../../packages/auth/src/eco-contributors.json')
const ECO_ENTRIES = Object.entries(ECO.contributors)
const [ECO_ID, ECO_ENTRY] = (ECO_ENTRIES[0] ?? ['0', { login: '', repos: [] }]) as [
  string,
  { login: string; repos: string[] },
]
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
  // Người đóng góp: MEMBER, liên kết GitHub có ID SỐ trong danh sách ⇒ đủ điều kiện.
  await mk('dong-gop', {
    role: 'MEMBER',
    profilePublic: true,
    oauthAccounts: {
      create: { provider: 'github', providerAccountId: ECO_ID, handle: ECO_ENTRY.login },
    },
  })
  // Mạo danh: chiếm LOGIN của người đóng góp (đổi tên GitHub) nhưng ID khác ⇒ KHÔNG đủ điều kiện.
  await mk('chiem-login', {
    role: 'MEMBER',
    profilePublic: true,
    oauthAccounts: {
      create: { provider: 'github', providerAccountId: `${P}gh3`, handle: ECO_ENTRY.login },
    },
  })
  // ID đúng nhưng ở nhà cung cấp khác (google) ⇒ không tính.
  await mk('google-trung-id', {
    role: 'MEMBER',
    profilePublic: true,
    oauthAccounts: { create: { provider: 'google', providerAccountId: ECO_ID } },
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

test('bản chụp người đóng góp không rỗng (rỗng ⇒ các test dưới không còn ý nghĩa)', () => {
  expect(ECO_ENTRIES.length).toBeGreaterThan(0)
})

test('danh sách chỉ có hồ sơ bật + đủ điều kiện, không lộ trường riêng', async () => {
  const res = await request(app).get('/api/people?limit=100')
  expect(res.status).toBe(200)
  const names = res.body
    .map((p: { username: string }) => p.username)
    .filter((u: string) => u.startsWith(P))
  expect(names.sort()).toEqual([`${P}bat-author`, `${P}dong-gop`, `${P}github`])
  for (const p of res.body) {
    expect(Object.keys(p).sort()).toEqual(
      ['avatarUrl', 'bio', 'displayName', 'github', 'repos', 'username', 'website'].sort()
    )
  }
})

test.each([
  'tat',
  'member-khong-gh',
  'member-co-gh',
  'chiem-login',
  'google-trung-id',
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

test('người đóng góp GitHub (theo ID) hiện hồ sơ + repo đã đóng góp', async () => {
  const res = await request(app).get(`/api/people/${P}dong-gop`)
  expect(res.status).toBe(200)
  expect(res.body.github).toBe(ECO_ENTRY.login)
  expect(res.body.repos).toEqual([...ECO_ENTRY.repos].sort())
  expect(JSON.stringify(res.body)).not.toContain(ECO_ID)
})

test('tác giả không phải người đóng góp ⇒ repos rỗng', async () => {
  const res = await request(app).get(`/api/people/${P}bat-author`)
  expect(res.body.repos).toEqual([])
})

test('người đóng góp TẮT hồ sơ ⇒ 404', async () => {
  await prisma.user.update({ where: { username: `${P}dong-gop` }, data: { profilePublic: false } })
  const res = await request(app).get(`/api/people/${P}dong-gop`)
  expect(res.status).toBe(404)
})
