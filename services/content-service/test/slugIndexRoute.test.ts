// Chỉ mục slug gắn vào 3 route đọc công khai (hạn mức Neon 08/12/2026). Canh: slug lạ ⇒ 404 NOT_FOUND mà KHÔNG
// hỏi bảng; slug thật vẫn 200; một request ghi bất kỳ xoá chỉ mục nên hàng mới hiện ra ngay.
process.env.INTERNAL_API_TOKEN = 'test-token'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
process.env.SLUG_INDEX = 'on'
const request = require('supertest')
const { app } = require('../src/index')
const { prisma } = require('@tsumind/db')

const get = (path: string) => request(app).get(path).set('x-internal-token', 'test-token')

const stamp = Date.now()
const LIVE = `slug-index-live-${stamp}`
const LATE = `slug-index-late-${stamp}`
const PROJ = `slug-index-proj-${stamp}`

beforeAll(async () => {
  await prisma.post.create({
    data: { slug: LIVE, title: 'Bài sống', contentMd: 'x', published: true },
  })
  await prisma.project.create({
    data: { slug: PROJ, name: 'Dự án', summary: 'x', published: true },
  })
})

afterAll(async () => {
  await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_hard_delete = 'on'`),
    prisma.$executeRawUnsafe(`DELETE FROM "Post" WHERE slug IN ($1, $2)`, LIVE, LATE),
    prisma.$executeRawUnsafe(`DELETE FROM "Project" WHERE slug = $1`, PROJ),
  ])
  await prisma.$disconnect()
  delete process.env.INTERNAL_API_TOKEN
  process.env.SLUG_INDEX = 'off'
})

afterEach(() => jest.restoreAllMocks())

test('slug lạ ⇒ 404 NOT_FOUND, không gọi findUnique (không chạm DB mỗi lượt bot)', async () => {
  await get(`/api/posts/${LIVE}`) // nạp chỉ mục
  const post = jest.spyOn(prisma.post, 'findUnique')
  const doc = jest.spyOn(prisma.doc, 'findUnique')
  const project = jest.spyOn(prisma.project, 'findUnique')
  for (const [path, spy] of [
    [`/api/posts/bai-toa-soan-da-go-${stamp}`, post],
    [`/api/docs/tai-lieu-da-go-${stamp}`, doc],
    [`/api/projects/du-an-da-go-${stamp}`, project],
  ] as const) {
    const res = await get(path)
    expect(res.status).toBe(404)
    expect(res.body.code).toBe('NOT_FOUND')
    expect(spy).not.toHaveBeenCalled()
  }
})

test('slug thật vẫn đi đường cũ ⇒ 200', async () => {
  expect((await get(`/api/posts/${LIVE}`)).status).toBe(200)
  expect((await get(`/api/projects/${PROJ}`)).status).toBe(200)
})

test('request ghi bất kỳ xoá chỉ mục ⇒ hàng mới hiện ra ngay', async () => {
  expect((await get(`/api/posts/${LATE}`)).status).toBe(404)
  await prisma.post.create({
    data: { slug: LATE, title: 'Bài mới', contentMd: 'x', published: true },
  })
  // Đường ghi thật (admin) đi qua cùng middleware; ở đây chỉ cần MỘT request không phải GET.
  await request(app).post('/api/admin/posts').set('x-internal-token', 'test-token').send({})
  expect((await get(`/api/posts/${LATE}`)).status).toBe(200)
})

export {}
