// Xoá mềm của nội dung - hai bất biến, canh riêng.
//
// (1) Dự án đã xoá mềm KHÔNG được lọt ra đường đọc công khai. Thêm cột
//     `deletedAt` mà quên bộ lọc là dự án "đã xoá" vẫn hiển thị bình thường, và
//     không có gì báo lỗi - chỉ chủ dự án nhìn thấy mới biết.
//
// (2) Xoá CỨNG phải bị chặn ở cấp database. Hai tầng trên (không có route
//     DELETE, và requireAdmin) đều nằm ở tầng mã; test này chứng minh tầng thứ
//     ba thật sự tồn tại chứ không phải chỉ có trong tài liệu.
process.env.INTERNAL_API_TOKEN = 'test-token'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
const request = require('supertest')
const { app } = require('../src/index')
const { prisma } = require('@tsumind/db')

const withToken = (path: string) => request(app).get(path).set('x-internal-token', 'test-token')

const stamp = Date.now()
const LIVE = `soft-delete-live-${stamp}`

beforeAll(async () => {
  await prisma.post.create({
    data: { slug: LIVE, title: 'Bài còn sống', contentMd: 'x', published: true },
  })
})

afterAll(async () => {
  // Dọn bằng đường thoát có chủ đích - chính là đường duy nhất xoá cứng được.
  await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_hard_delete = 'on'`),
    prisma.$executeRawUnsafe(`DELETE FROM "Post" WHERE slug = $1`, LIVE),
  ])
  await prisma.$disconnect()
  delete process.env.INTERNAL_API_TOKEN
})

describe('trigger chặn xoá cứng ở cấp database', () => {
  test('prisma.post.delete() bị từ chối', async () => {
    const victim = await prisma.post.findUnique({ where: { slug: LIVE } })
    await expect(prisma.post.delete({ where: { id: victim.id } })).rejects.toThrow(/Xoá cứng/)
    // Bản ghi vẫn còn nguyên - trigger chặn TRƯỚC khi xoá, không phải chặn nửa vời.
    expect(await prisma.post.findUnique({ where: { slug: LIVE } })).not.toBeNull()
  })

  test('Doc cũng được gác - bài và tài liệu cũ còn lưu dù không route nào đọc', async () => {
    const doc = await prisma.doc.create({
      data: { slug: `soft-delete-doc-probe-${stamp}`, title: 'probe', contentMd: 'x' },
    })
    await expect(prisma.doc.delete({ where: { id: doc.id } })).rejects.toThrow(/Xoá cứng/)
    await prisma.$transaction([
      prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_hard_delete = 'on'`),
      prisma.$executeRawUnsafe(`DELETE FROM "Doc" WHERE id = $1`, doc.id),
    ])
  })
})

describe('xoá mềm cho dự án (đợt 5)', () => {
  const SLUG = `soft-delete-project-${stamp}`

  beforeAll(async () => {
    await prisma.project.create({
      data: { slug: SLUG, name: 'Dự án nghiệm thu', summary: 'x', published: true },
    })
  })

  afterAll(async () => {
    await prisma.$transaction([
      prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_hard_delete = 'on'`),
      prisma.$executeRawUnsafe(`DELETE FROM "Project" WHERE slug = $1`, SLUG),
    ])
  })

  test('dự án đã xoá mềm biến khỏi đường đọc công khai', async () => {
    expect((await withToken(`/api/projects/${SLUG}`)).status).toBe(200)

    await prisma.project.update({ where: { slug: SLUG }, data: { deletedAt: new Date() } })

    const gone = await withToken(`/api/projects/${SLUG}`)
    expect(gone.status).toBe(404)
    expect(gone.body.code).toBe('NOT_FOUND')
    const list = await withToken('/api/projects?limit=100')
    expect(list.body.map((p: { slug: string }) => p.slug)).not.toContain(SLUG)

    await prisma.project.update({ where: { slug: SLUG }, data: { deletedAt: null } })
  })

  test('bỏ công bố ⇒ 404 NOT_FOUND và không có trong danh sách (ISR không giữ bản cũ)', async () => {
    await prisma.project.update({ where: { slug: SLUG }, data: { published: false } })
    try {
      const r = await withToken(`/api/projects/${SLUG}`)
      expect([r.status, r.body.code]).toEqual([404, 'NOT_FOUND'])
      const list = await withToken('/api/projects?limit=100')
      expect(list.body.map((p: { slug: string }) => p.slug)).not.toContain(SLUG)
    } finally {
      await prisma.project.update({ where: { slug: SLUG }, data: { published: true } })
    }
  })

  test('bản ghi vẫn còn trong DB sau khi xoá mềm - khôi phục được', async () => {
    await prisma.project.update({ where: { slug: SLUG }, data: { deletedAt: new Date() } })
    const still = await prisma.project.findUnique({ where: { slug: SLUG } })
    expect(still).not.toBeNull()
    expect(still.deletedAt).not.toBeNull()
    await prisma.project.update({ where: { slug: SLUG }, data: { deletedAt: null } })
  })

  test('trigger chặn xoá cứng Project', async () => {
    const p = await prisma.project.findUnique({ where: { slug: SLUG } })
    await expect(prisma.project.delete({ where: { id: p.id } })).rejects.toThrow(/Xoá cứng/)
  })
})

export {}
