// UX3-e (SEC-05/ED-07): presign ảnh chỉ nhận loại + kích thước cho phép; confirm kiểm magic bytes thật;
// /api/files lọc theo chủ; upload thô chỉ ADMIN+ và <= 10 MB.
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
delete process.env.INTERNAL_API_TOKEN

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { app, mediaStore } = require('../src/index')
const media = require('../src/media')

const A = 'test-media-a'
const B = 'test-media-b'
const MOD = 'test-media-mod'

const asUser = async (sub: string) => ({
  Authorization: `Bearer ${await signIdentity({ sub }, process.env.INTERNAL_IDENTITY_SECRET)}`,
})
const text = (s: string) => new TextEncoder().encode(s)
const pad = (head: number[]) => Uint8Array.from(head.concat(new Array(32).fill(0)))
const PNG = pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const HTML = text('<html><script>alert(1)</script></html>')

const ids: Record<string, string> = {}
const original = { ...mediaStore }
let removed: string[] = []

beforeAll(async () => {
  const users: Array<[string, string]> = [
    [A, 'MEMBER'],
    [B, 'MEMBER'],
    [MOD, 'MODERATOR'],
  ]
  for (const [u, role] of users) {
    const row = await prisma.user.upsert({
      where: { username: u },
      update: { role },
      create: { username: u, email: `${u}@tsumind.local`, displayName: u, role },
    })
    ids[u] = row.id
  }
})
afterAll(async () => {
  await prisma.fileObject.deleteMany({ where: { ownerId: { in: Object.values(ids) } } })
  await prisma.user.deleteMany({ where: { username: { in: [A, B, MOD] } } })
  await prisma.$disconnect()
})
beforeEach(() => {
  removed = []
  Object.assign(mediaStore, original)
  mediaStore.remove = async (k: string) => void removed.push(k)
})

const presign = async (who: string, body: Record<string, unknown>) =>
  request(app)
    .post('/api/presign')
    .set(await asUser(who))
    .send(body)
const confirm = async (who: string, key: unknown) =>
  request(app)
    .post('/api/presign/confirm')
    .set(await asUser(who))
    .send({ key })

describe('media: sniffImage', () => {
  test('nhận đúng 5 loại, từ chối HTML', () => {
    expect(media.sniffImage(PNG)).toBe('image/png')
    expect(media.sniffImage(pad([0xff, 0xd8, 0xff]))).toBe('image/jpeg')
    expect(media.sniffImage(text('GIF89a....'))).toBe('image/gif')
    expect(media.sniffImage(text('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp')
    expect(media.sniffImage(text('\0\0\0\x1cftypavif'))).toBe('image/avif')
    expect(media.sniffImage(HTML)).toBeNull()
  })
})

describe('POST /api/presign', () => {
  test('loại ngoài danh sách (SVG, HTML) ⇒ 415', async () => {
    for (const t of ['image/svg+xml', 'text/html', 'application/octet-stream', undefined]) {
      const r = await presign(A, { contentType: t, size: 10 })
      expect(r.status).toBe(415)
    }
  })
  test('thiếu/sai size ⇒ 400, quá 5 MB ⇒ 413', async () => {
    expect((await presign(A, { contentType: 'image/png' })).status).toBe(400)
    expect((await presign(A, { contentType: 'image/png', size: '10' })).status).toBe(400)
    expect((await presign(A, { contentType: 'image/png', size: 1.5 })).status).toBe(400)
    const over = await presign(A, { contentType: 'image/png', size: media.MEDIA_MAX_BYTES + 1 })
    expect(over.status).toBe(413)
  })
  test('hợp lệ ⇒ khoá posts/<userId>/<năm>/<ngẫu nhiên>.<đuôi>', async () => {
    const r = await presign(A, { contentType: 'image/webp', size: 1234 })
    expect(r.status).toBe(200)
    expect(r.body.key.startsWith(`posts/${ids[A]}/${new Date().getUTCFullYear()}/`)).toBe(true)
    expect(r.body.key.endsWith('.webp')).toBe(true)
    expect(r.body.maxBytes).toBe(media.MEDIA_MAX_BYTES)
  })
})

describe('POST /api/presign/confirm', () => {
  const uploaded = (head: Uint8Array, size = 100) => {
    mediaStore.head = async () => ({ size, contentType: 'x' })
    mediaStore.readHead = async () => head
  }
  test('byte thật khớp ⇒ ghi FileObject có ownerId', async () => {
    const { body } = await presign(A, { contentType: 'image/png', size: 100 })
    uploaded(PNG)
    const r = await confirm(A, body.key)
    expect(r.status).toBe(200)
    const row = await prisma.fileObject.findUnique({ where: { key: body.key } })
    expect(row.ownerId).toBe(ids[A])
    expect(row.contentType).toBe('image/png')
    expect(removed).toEqual([])
  })
  test('khai png nhưng gửi HTML ⇒ 422 và object bị xoá, không ghi DB', async () => {
    const { body } = await presign(A, { contentType: 'image/png', size: 100 })
    uploaded(HTML)
    const r = await confirm(A, body.key)
    expect(r.status).toBe(422)
    expect(removed).toEqual([body.key])
    expect(await prisma.fileObject.findUnique({ where: { key: body.key } })).toBeNull()
  })
  test('tệp thật quá trần ⇒ 413 và bị xoá', async () => {
    const { body } = await presign(A, { contentType: 'image/png', size: 100 })
    uploaded(PNG, media.MEDIA_MAX_BYTES + 1)
    expect((await confirm(A, body.key)).status).toBe(413)
    expect(removed).toEqual([body.key])
  })
  test('khoá của người khác hoặc sai khuôn ⇒ 400, không xoá gì', async () => {
    const { body } = await presign(A, { contentType: 'image/png', size: 100 })
    expect((await confirm(B, body.key)).status).toBe(400)
    expect((await confirm(A, '../../etc/passwd')).status).toBe(400)
    expect((await confirm(A, 42)).status).toBe(400)
    expect(removed).toEqual([])
  })
  test('chưa tải lên ⇒ 404', async () => {
    const { body } = await presign(A, { contentType: 'image/png', size: 100 })
    mediaStore.head = async () => null
    expect((await confirm(A, body.key)).status).toBe(404)
  })
})

describe('GET /api/files lọc theo chủ, POST /api/upload ADMIN+', () => {
  test('MEMBER chỉ thấy tệp của mình, MODERATOR thấy cả hai', async () => {
    const key = (u: string) => `test-media-own/${u}`
    await prisma.fileObject.createMany({
      data: [A, B].map((u) => ({
        key: key(u),
        fileName: u,
        contentType: 'image/png',
        size: 1,
        ownerId: ids[u],
      })),
    })
    const mine = await request(app)
      .get('/api/files?page_size=200')
      .set(await asUser(A))
    const keys = mine.body.data.map((x: { key: string }) => x.key)
    expect(keys).toContain(key(A))
    expect(keys).not.toContain(key(B))
    const all = await request(app)
      .get('/api/files?page_size=200')
      .set(await asUser(MOD))
    const allKeys = all.body.data.map((x: { key: string }) => x.key)
    expect(allKeys).toEqual(expect.arrayContaining([key(A), key(B)]))
  })
  test('upload thô: MEMBER ⇒ 403', async () => {
    const r = await request(app)
      .post('/api/upload')
      .set('Content-Type', 'application/octet-stream')
      .set(await asUser(A))
      .send(Buffer.from('x'))
    expect(r.status).toBe(403)
  })
})

export {}
