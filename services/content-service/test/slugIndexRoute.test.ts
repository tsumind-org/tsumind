// Chỉ mục slug gắn vào GET /api/projects/:slug (hạn mức Neon 08/12/2026). Canh: slug lạ ⇒ 404 NOT_FOUND mà KHÔNG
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

beforeAll(async () => {
  await prisma.project.create({
    data: { slug: LIVE, name: 'Dự án sống', summary: 'x', published: true },
  })
})

afterAll(async () => {
  await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_hard_delete = 'on'`),
    prisma.$executeRawUnsafe(`DELETE FROM "Project" WHERE slug IN ($1, $2)`, LIVE, LATE),
  ])
  await prisma.$disconnect()
  delete process.env.INTERNAL_API_TOKEN
  process.env.SLUG_INDEX = 'off'
})

afterEach(() => jest.restoreAllMocks())

test('slug lạ ⇒ 404 NOT_FOUND, không gọi findUnique (không chạm DB mỗi lượt bot)', async () => {
  await get(`/api/projects/${LIVE}`) // nạp chỉ mục
  const spy = jest.spyOn(prisma.project, 'findUnique')
  const res = await get(`/api/projects/du-an-da-go-${stamp}`)
  expect(res.status).toBe(404)
  expect(res.body.code).toBe('NOT_FOUND')
  expect(spy).not.toHaveBeenCalled()
})

test('slug thật vẫn đi đường cũ ⇒ 200', async () => {
  expect((await get(`/api/projects/${LIVE}`)).status).toBe(200)
})

test('request ghi bất kỳ xoá chỉ mục ⇒ hàng mới hiện ra ngay', async () => {
  expect((await get(`/api/projects/${LATE}`)).status).toBe(404)
  await prisma.project.create({
    data: { slug: LATE, name: 'Dự án mới', summary: 'x', published: true },
  })
  // Đường ghi thật (admin) đi qua cùng middleware; ở đây chỉ cần MỘT request không phải GET.
  await request(app).post('/api/admin/projects').set('x-internal-token', 'test-token').send({})
  expect((await get(`/api/projects/${LATE}`)).status).toBe(200)
})

export {}
