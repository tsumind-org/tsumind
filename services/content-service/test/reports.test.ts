// BCND: báo cáo nội dung - POST công khai + /api/admin/reports.
// Bất biến canh ở đây: đích phải tồn tại và công khai; Turnstile sai chặn; giới hạn tần suất; trùng không tạo mới;
// không lưu IP thô; chỉ MODERATOR+ (2FA) xem/xử lý; đóng báo cáo bắt buộc ghi chú; mọi đổi trạng thái có sự kiện;
// báo cáo đã đóng quá 180 ngày bị dọn.
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
delete process.env.INTERNAL_API_TOKEN
process.env.RATE_LIMIT_REPORTS_MAX = '1000'

export {}

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { app } = require('../src/index')
const reports = require('../src/reports')

const MOD = 'test-mod-baocao'
const MEMBER = 'test-member-baocao'
const PREFIX = 'test-bao-cao-'
const SLUG = `${PREFIX}bai`

const asUser = async (sub: string) => ({
  Authorization: `Bearer ${await signIdentity({ sub }, process.env.INTERNAL_IDENTITY_SECRET)}`,
})

const clean = () =>
  prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_hard_delete = 'on'`),
    prisma.$executeRawUnsafe(`DELETE FROM "ContentReport" WHERE "targetSlug" LIKE '${PREFIX}%'`),
    prisma.$executeRawUnsafe(`DELETE FROM "Post" WHERE slug LIKE '${PREFIX}%'`),
    prisma.$executeRawUnsafe(`DELETE FROM "Project" WHERE slug LIKE '${PREFIX}%'`),
  ])

const body = (over: Record<string, unknown> = {}) => ({
  targetType: 'POST',
  targetSlug: SLUG,
  reason: 'SPAM',
  detail: 'Bài này chứa liên kết quảng cáo không liên quan.',
  truthful: true,
  ...over,
})

beforeAll(async () => {
  await clean()
  for (const [username, role] of [
    [MOD, 'MODERATOR'],
    [MEMBER, 'MEMBER'],
  ]) {
    await prisma.user.upsert({
      where: { username },
      update: { role },
      create: { username, email: `${username}@tsumind.local`, displayName: username, role },
    })
  }
  await prisma.user.update({
    where: { username: MOD },
    data: {
      totp: {
        upsert: {
          create: { secretEnc: 'test', confirmedAt: new Date() },
          update: { confirmedAt: new Date() },
        },
      },
    },
  })
  await prisma.post.create({
    data: { slug: SLUG, title: 'Bài thử báo cáo', contentMd: 'x', published: true },
  })
  await prisma.post.create({
    data: { slug: `${PREFIX}nhap`, title: 'Nháp', contentMd: 'x', published: false },
  })
})

afterAll(async () => {
  await clean()
  await prisma.$disconnect()
})

describe('parseReport', () => {
  it('từ chối thiếu xác nhận trung thực, lý do lạ, mô tả ngắn/dài, URL sai, email sai', () => {
    expect(reports.parseReport(body({ truthful: false })).ok).toBe(false)
    expect(reports.parseReport(body({ reason: 'LA' })).ok).toBe(false)
    expect(reports.parseReport(body({ detail: 'ngắn' })).ok).toBe(false)
    expect(reports.parseReport(body({ detail: 'x'.repeat(2001) })).ok).toBe(false)
    expect(reports.parseReport(body({ evidenceUrl: 'javascript:alert(1)' })).ok).toBe(false)
    expect(reports.parseReport(body({ contactEmail: 'khong-phai-email' })).ok).toBe(false)
    expect(reports.parseReport(body({ targetType: 'USER' })).ok).toBe(false)
  })
  it('chuẩn hoá email về chữ thường và giữ URL https', () => {
    const r = reports.parseReport(
      body({ contactEmail: 'A@B.Com', evidenceUrl: 'https://vi-du.vn/x' })
    )
    expect(r.ok && r.value.contactEmail).toBe('a@b.com')
    expect(r.ok && r.value.evidenceUrl).toBe('https://vi-du.vn/x')
  })
})

describe('hashIp', () => {
  it('không chứa IP thô, ổn định trong ngày, đổi theo ngày', () => {
    const d1 = new Date('2026-12-17T10:00:00Z')
    const d2 = new Date('2026-12-18T10:00:00Z')
    const h = reports.hashIp('203.0.113.9', d1)
    expect(h).not.toContain('203')
    expect(h).toBe(reports.hashIp('203.0.113.9', new Date('2026-12-17T23:00:00Z')))
    expect(h).not.toBe(reports.hashIp('203.0.113.9', d2))
    expect(reports.newReportCode()).toMatch(/^BC-[A-Z2-9]{6}$/)
  })
})

describe('POST /api/reports', () => {
  it('tạo báo cáo, ghi sự kiện đầu và KHÔNG lưu IP thô', async () => {
    const res = await request(app)
      .post('/api/reports')
      .set('x-forwarded-for', '198.51.100.7')
      .send(body())
    expect(res.status).toBe(201)
    expect(res.body.code).toMatch(/^BC-/)
    const row = await prisma.contentReport.findUnique({
      where: { code: res.body.code },
      include: { events: true },
    })
    expect(row.status).toBe('MOI')
    expect(row.targetTitle).toBe('Bài thử báo cáo')
    expect(row.ipHash).toHaveLength(32)
    expect(JSON.stringify(row)).not.toContain('198.51.100.7')
    expect(row.events).toHaveLength(1)
  })

  it('404 khi đích không tồn tại hoặc chưa công khai', async () => {
    const a = await request(app)
      .post('/api/reports')
      .send(body({ targetSlug: `${PREFIX}khong-co` }))
    const b = await request(app)
      .post('/api/reports')
      .send(body({ targetSlug: `${PREFIX}nhap` }))
    expect(a.status).toBe(404)
    expect(b.status).toBe(404)
  })

  it('trùng (cùng người + đích + lý do trong 24 giờ) ⇒ 200, không tạo bản ghi mới', async () => {
    const send = () =>
      request(app)
        .post('/api/reports')
        .set('x-forwarded-for', '198.51.100.20')
        .send(body({ reason: 'LUA_DAO' }))
    const first = await send()
    const second = await send()
    expect(first.status).toBe(201)
    expect(second.status).toBe(200)
    expect(second.body).toEqual({ duplicate: true })
  })

  it('400 khi dữ liệu sai', async () => {
    const res = await request(app)
      .post('/api/reports')
      .send(body({ detail: 'x' }))
    expect(res.status).toBe(400)
  })
})

describe('đích là ứng dụng trong danh bạ', () => {
  it('nhận ứng dụng chưa có dự án trong DB, từ chối mã lạ', async () => {
    expect(await prisma.project.count({ where: { slug: 'tsu2015' } })).toBe(0)
    expect(await reports.resolveTarget('APP', 'tsu2015')).toBe('Tsu 2015')
    expect(await reports.resolveTarget('APP', 'khong-co-that')).toBeNull()
    expect(await reports.resolveTarget('APP', 'constructor')).toBeNull()
    // Chỉ đích ỨNG DỤNG đi qua danh bạ; dự án vẫn phải có thật và công khai.
    expect(await reports.resolveTarget('PROJECT', 'tsu2015')).toBeNull()
  })
})

describe('đích đã xoá mềm và header IP giả', () => {
  it('dự án xoá mềm ⇒ 404', async () => {
    const slug = `${PREFIX}du-an-xoa`
    await prisma.project.create({
      data: { slug, name: 'Dự án đã gỡ', summary: 'x', published: true, deletedAt: new Date() },
    })
    const res = await request(app)
      .post('/api/reports')
      .send(body({ targetType: 'PROJECT', targetSlug: slug }))
    expect(res.status).toBe(404)
  })

  it('x-tsu-client-ip không kèm internal token bị bỏ qua (không giả được IP)', async () => {
    const send = (ip: string) =>
      request(app)
        .post('/api/reports')
        .set('x-tsu-client-ip', ip)
        .send(body({ reason: 'DU_LIEU_CA_NHAN' }))
    const a = await send('10.9.9.1')
    const b = await send('10.9.9.2')
    expect(a.status).toBe(201)
    // Cùng IP ngang hàng thật ⇒ coi là trùng dù header khác nhau.
    expect(b.status).toBe(200)
    expect(b.body.duplicate).toBe(true)
  })
})

describe('Turnstile ở máy chủ', () => {
  const realFetch = global.fetch
  afterEach(() => {
    global.fetch = realFetch
    delete process.env.TURNSTILE_SECRET_KEY
  })

  it('token sai ⇒ 400; token đúng ⇒ 201', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'khoa-thu-khong-that'
    global.fetch = jest.fn(async (_u: unknown, init: { body: URLSearchParams }) => ({
      ok: true,
      json: async () => ({ success: init.body.get('response') === 'token-tot' }),
    })) as unknown as typeof fetch
    const bad = await request(app)
      .post('/api/reports')
      .send(body({ turnstileToken: 'token-xau' }))
    const missing = await request(app).post('/api/reports').send(body())
    const good = await request(app)
      .post('/api/reports')
      .set('x-forwarded-for', '198.51.100.31')
      .send(body({ reason: 'KHAC', turnstileToken: 'token-tot' }))
    expect(bad.status).toBe(400)
    expect(missing.status).toBe(400)
    expect(good.status).toBe(201)
  })
})

describe('giới hạn theo đích', () => {
  it('quá ngưỡng báo cáo/ngày/đích ⇒ 200 gộp, không tạo thêm bản ghi (không khoá được người báo cáo)', async () => {
    const slug = `${PREFIX}nong`
    await prisma.post.create({ data: { slug, title: 'Bài nóng', contentMd: 'x', published: true } })
    const lim = Number(process.env.REPORTS_PER_TARGET_DAY) || 20
    await prisma.contentReport.createMany({
      data: Array.from({ length: lim }, (_, i) => ({
        code: `BC-TEST${String(i).padStart(2, '0')}`,
        targetType: 'POST' as const,
        targetSlug: slug,
        targetTitle: 'Bài nóng',
        reason: 'SPAM' as const,
        detail: 'đã có sẵn nhiều báo cáo',
        ipHash: `h${i}`,
      })),
    })
    const res = await request(app)
      .post('/api/reports')
      .set('x-forwarded-for', '198.51.100.99')
      .send(body({ targetSlug: slug }))
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ duplicate: true })
    expect(await prisma.contentReport.count({ where: { targetSlug: slug } })).toBe(lim)
    await prisma.contentReport.deleteMany({ where: { targetSlug: slug } })
  })
})

describe('/api/admin/reports', () => {
  let id: string
  beforeAll(async () => {
    const r = await prisma.contentReport.create({
      data: {
        code: 'BC-ADMIN1',
        targetType: 'POST',
        targetSlug: SLUG,
        targetTitle: 'Bài thử báo cáo',
        reason: 'VI_PHAM_BAN_QUYEN',
        detail: 'Sao chép bài viết của người khác.',
        ipHash: 'abc',
      },
    })
    id = r.id
  })

  it('401 không đăng nhập, 403 với MEMBER', async () => {
    expect((await request(app).get('/api/admin/reports')).status).toBe(401)
    const res = await request(app)
      .get('/api/admin/reports')
      .set(await asUser(MEMBER))
    expect(res.status).toBe(403)
    const patch = await request(app)
      .patch(`/api/admin/reports/${id}`)
      .set(await asUser(MEMBER))
      .send({ status: 'DANG_XU_LY' })
    expect(patch.status).toBe(403)
  })

  it('MODERATOR liệt kê, lọc theo lý do/từ khoá, có đếm theo trạng thái', async () => {
    const h = await asUser(MOD)
    const all = await request(app).get('/api/admin/reports').set(h)
    expect(all.status).toBe(200)
    expect(all.body.counts.MOI).toBeGreaterThanOrEqual(1)
    const f = await request(app)
      .get('/api/admin/reports')
      .query({ reason: 'VI_PHAM_BAN_QUYEN', q: 'ADMIN1' })
      .set(h)
    expect(f.body.data.map((r: { code: string }) => r.code)).toEqual(['BC-ADMIN1'])
    const none = await request(app)
      .get('/api/admin/reports')
      .query({ q: 'khong-ton-tai-xyz' })
      .set(h)
    expect(none.body.data).toHaveLength(0)
  })

  it('đóng báo cáo phải có ghi chú; đổi trạng thái ghi sự kiện; 409 khi trùng trạng thái', async () => {
    const h = await asUser(MOD)
    const noNote = await request(app)
      .patch(`/api/admin/reports/${id}`)
      .set(h)
      .send({ status: 'DA_XU_LY' })
    expect(noNote.status).toBe(400)
    const bad = await request(app).patch(`/api/admin/reports/${id}`).set(h).send({ status: 'LA' })
    expect(bad.status).toBe(400)

    const ongoing = await request(app)
      .patch(`/api/admin/reports/${id}`)
      .set(h)
      .send({ status: 'DANG_XU_LY' })
    expect(ongoing.status).toBe(200)
    const same = await request(app)
      .patch(`/api/admin/reports/${id}`)
      .set(h)
      .send({ status: 'DANG_XU_LY' })
    expect(same.status).toBe(409)
    const done = await request(app)
      .patch(`/api/admin/reports/${id}`)
      .set(h)
      .send({ status: 'DA_XU_LY', note: 'Đã gỡ bài vi phạm' })
    expect(done.status).toBe(200)
    expect(done.body.closedAt).toBeTruthy()
    expect(done.body.resolution).toBe('Đã gỡ bài vi phạm')

    const detail = await request(app).get(`/api/admin/reports/${id}`).set(h)
    expect(detail.body.events.map((e: { toStatus: string }) => e.toStatus)).toEqual([
      'DANG_XU_LY',
      'DA_XU_LY',
    ])
    expect(detail.body.events[1].actorName).toBe(MOD)

    const reopen = await request(app)
      .patch(`/api/admin/reports/${id}`)
      .set(h)
      .send({ status: 'MOI' })
    expect(reopen.body.closedAt).toBeNull()
  })

  it('404 với id lạ', async () => {
    const res = await request(app)
      .get('/api/admin/reports/khong-co')
      .set(await asUser(MOD))
    expect(res.status).toBe(404)
  })
})

describe('purgeClosedReports', () => {
  it('xoá báo cáo đã đóng quá 180 ngày (kèm sự kiện), giữ báo cáo mở và báo cáo đóng gần đây', async () => {
    const now = new Date()
    const old = new Date(now.getTime() - 181 * 86_400_000)
    const recent = new Date(now.getTime() - 10 * 86_400_000)
    const mk = (code: string, status: string, closedAt: Date | null) =>
      prisma.contentReport.create({
        data: {
          code,
          targetType: 'POST',
          targetSlug: `${PREFIX}don`,
          targetTitle: 't',
          reason: 'SPAM',
          detail: 'dọn dẹp thử nghiệm',
          ipHash: 'z',
          status,
          closedAt,
          events: { create: { toStatus: status } },
        },
      })
    await mk('BC-OLD001', 'DA_XU_LY', old)
    await mk('BC-NEW001', 'BAC_BO', recent)
    await mk('BC-OPEN01', 'MOI', null)
    const n = await reports.purgeClosedReports(now)
    expect(n).toBeGreaterThanOrEqual(1)
    const left = await prisma.contentReport.findMany({ where: { targetSlug: `${PREFIX}don` } })
    expect(left.map((r: { code: string }) => r.code).sort()).toEqual(['BC-NEW001', 'BC-OPEN01'])
    const events = await prisma.contentReportEvent.count({
      where: { report: { code: 'BC-OLD001' } },
    })
    expect(events).toBe(0)
  })
})
