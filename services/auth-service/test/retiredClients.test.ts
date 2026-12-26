// XD-0017: ứng dụng đã bỏ tài khoản. Trước ngày ngừng không được mất gì; đúng ngày thì xoá hết phần của nó và chỉ của nó.
export {}

process.env.NODE_ENV = 'test'
// Tự nạp .env như rateLimitStore.test.ts: không có thì chỉ xanh khi một tệp khác chạy trước trong cùng worker.
require('dotenv').config({ quiet: true, path: require('path').join(__dirname, '../../../.env') })

const { prisma } = require('@tsumind/db')
const { RETIRED_CLIENTS, isRetired, purgeRetiredClient } = require('../src/retiredClients')

const RETIRE = Date.parse(RETIRED_CLIENTS.tsudisk.retireAt)
const TRUOC = new Date(RETIRE - 1)
const SAU = new Date(RETIRE)
const KHAC = 'test-xd17-khac'
const USER = 'test-xd17-user'
let userId = ''
let clientSan: { disabledAt: Date | null } | null = null

const dem = async (clientId: string) => ({
  oidc: await prisma.oidcPayload.count({
    where: { id: { startsWith: 'test-xd17-' }, payload: { path: ['clientId'], equals: clientId } },
  }),
  may: await prisma.appInstallation.count({ where: { userId, clientId } }),
  dau: await prisma.rpSubject.count({ where: { sub: userId, clientId } }),
})

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { username: USER } })
  await prisma.oidcPayload.deleteMany({ where: { id: { startsWith: 'test-xd17-' } } })
  const u = await prisma.user.create({
    data: { username: USER, displayName: USER, email: `${USER}@example.invalid` },
  })
  userId = u.id
  clientSan = await prisma.oAuthClient.findUnique({ where: { id: 'tsudisk' } })
  await prisma.oAuthClient.upsert({
    where: { id: 'tsudisk' },
    update: { disabledAt: null },
    create: { id: 'tsudisk', name: 'TsuDisk', redirectUris: ['http://127.0.0.1/callback'] },
  })
  for (const clientId of ['tsudisk', KHAC]) {
    const g = `test-xd17-${clientId}`
    const payload = { accountId: userId, clientId }
    // Trigger ở DB tự ghi RpSubject khi có Grant.
    await prisma.oidcPayload.create({ data: { type: 'Grant', id: g, payload } })
    await prisma.oidcPayload.create({
      data: { type: 'RefreshToken', id: `${g}-rt`, grantId: g, payload },
    })
    await prisma.appInstallation.create({
      data: { userId, clientId, installationIdHash: 'a'.repeat(64) },
    })
  }
})

afterAll(async () => {
  await prisma.oidcPayload.deleteMany({ where: { id: { startsWith: 'test-xd17-' } } })
  await prisma.rpSubject.deleteMany({ where: { sub: userId } })
  await prisma.user.deleteMany({ where: { username: USER } })
  await prisma.deletedSubject.deleteMany({ where: { sub: userId } })
  if (clientSan)
    await prisma.oAuthClient.update({
      where: { id: 'tsudisk' },
      data: { disabledAt: clientSan.disabledAt },
    })
  else await prisma.oAuthClient.deleteMany({ where: { id: 'tsudisk' } })
  await prisma.$disconnect()
})

test('mốc ngừng: đúng 00:00 ngày 25/01/2027 giờ Việt Nam', () => {
  expect(new Date(RETIRE).toISOString()).toBe('2027-01-24T17:00:00.000Z')
  expect(isRetired('tsudisk', TRUOC)).toBe(false)
  expect(isRetired('tsudisk', SAU)).toBe(true)
})

test('Sound Db (HD-0273) ngừng cùng mốc, trước mốc vẫn đăng nhập được', () => {
  expect(isRetired('sounddb', TRUOC)).toBe(false)
  expect(isRetired('sounddb', SAU)).toBe(true)
})

test('ứng dụng khác và tên thuộc tính có sẵn của object không bao giờ bị coi là ngừng', () => {
  for (const id of ['tsulink', 'constructor', '__proto__', ''])
    expect(isRetired(id, new Date(RETIRE * 2))).toBe(false)
})

test('trước ngày ngừng: không xoá gì, client còn bật', async () => {
  expect(await purgeRetiredClient('tsudisk', TRUOC)).toBe(0)
  expect(await dem('tsudisk')).toEqual({ oidc: 2, may: 1, dau: 1 })
  const c = await prisma.oAuthClient.findUnique({ where: { id: 'tsudisk' } })
  expect(c.disabledAt).toBeNull()
})

test('ứng dụng không có trong danh sách: từ chối xoá dù gọi thẳng', async () => {
  expect(await purgeRetiredClient(KHAC, SAU)).toBe(0)
  expect(await dem(KHAC)).toEqual({ oidc: 2, may: 1, dau: 1 })
})

test('đến ngày: xoá hết phần của tsudisk, giữ tài khoản và ứng dụng khác, ghi nhật ký chỉ có số lượng', async () => {
  const tu = new Date()
  expect(await purgeRetiredClient('tsudisk', SAU)).toBeGreaterThanOrEqual(4)
  expect(await dem('tsudisk')).toEqual({ oidc: 0, may: 0, dau: 0 })
  expect(await dem(KHAC)).toEqual({ oidc: 2, may: 1, dau: 1 })
  expect(await prisma.user.count({ where: { id: userId } })).toBe(1)
  const c = await prisma.oAuthClient.findUnique({ where: { id: 'tsudisk' } })
  expect(c.disabledAt).toEqual(SAU)

  const vet = () =>
    prisma.trustAuditLog.findMany({
      where: { action: 'oauth_client.retire', targetId: 'tsudisk', createdAt: { gte: tu } },
    })
  const dong = await vet()
  expect(dong).toHaveLength(1)
  expect(JSON.stringify(dong[0])).not.toContain(userId)

  // Lượt sau không còn gì: không đẻ thêm dòng nhật ký mỗi giờ.
  expect(await purgeRetiredClient('tsudisk', SAU)).toBe(0)
  expect(await vet()).toHaveLength(1)
})
