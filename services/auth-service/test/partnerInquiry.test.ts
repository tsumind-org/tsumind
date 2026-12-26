// Biểu mẫu hợp tác: kiểm dữ liệu, thoát HTML, người nhận cố định, báo thật khi gửi hỏng.
import { newInquiryCode, parsePartnerInquiry, partnerInquiryHtml } from '../src/partnerInquiry'

const ok = {
  product: 'TsuFiles',
  topic: 'TICH_HOP',
  name: 'Trần An',
  organization: '',
  email: 'An@Example.vn',
  phone: '+84 90 123 4567',
  message: 'Chúng tôi muốn tích hợp sản phẩm.\nXin cho biết điều kiện.',
  consent: true,
}

test('dữ liệu đúng được chuẩn hoá, giữ xuống dòng', () => {
  const r = parsePartnerInquiry(ok)
  expect(r).toMatchObject({ ok: true, value: { email: 'an@example.vn' } })
  if (r.ok) expect(r.value.message).toContain('\n')
})

test.each([
  ['nhu cầu lạ', { topic: 'constructor' }],
  ['tên ngắn', { name: 'A' }],
  ['email thiếu tên miền', { email: 'a@b' }],
  ['hai người nhận', { email: 'a@b.vn,c@d.vn' }],
  ['điện thoại có chữ', { phone: 'goi toi nhe' }],
  ['nội dung ngắn', { message: 'ngắn' }],
  ['nội dung quá dài', { message: 'a'.repeat(3001) }],
  ['chưa đồng ý', { consent: 'true' }],
])('từ chối: %s', (_ten, over) => {
  expect(parsePartnerInquiry({ ...ok, ...over }).ok).toBe(false)
})

test('xuống dòng trong tên và email không lọt vào tiêu đề thư', () => {
  const r = parsePartnerInquiry({ ...ok, name: 'An\r\nBcc: x@y.vn' })
  if (!r.ok) throw new Error('phải nhận')
  expect(r.value.name).not.toMatch(/[\r\n]/)
})

test('HTML của người gửi bị thoát', () => {
  const r = parsePartnerInquiry({ ...ok, message: '<img src=x onerror=alert(1)> đủ dài rồi' })
  if (!r.ok) throw new Error('phải nhận')
  expect(partnerInquiryHtml(r.value, 'HT-AAAAAA')).not.toContain('<img')
})

test('mã đề nghị đúng dạng', () => {
  expect(newInquiryCode()).toMatch(/^HT-[A-HJ-NP-Z2-9]{6}$/)
})

describe('route', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const request = require('supertest')
  const sendMail = jest.fn()
  let app: unknown
  beforeAll(async () => {
    // Tự nạp .env như rateLimitStore.test.ts: không có thì chỉ xanh khi một tệp khác chạy trước trong cùng worker.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require('dotenv').config({
      quiet: true,
      path: require('path').join(__dirname, '../../../.env'),
    })
    // Trần tổng lưu bền trong DB: xoá phần của lượt chạy trước.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    await require('@tsumind/db').prisma.rateLimitBucket.deleteMany({
      where: { key: { contains: 'hop-tac-tong' } },
    })
    process.env.RATE_LIMIT_PARTNER_DAILY_MAX = '3'
    process.env.RATE_LIMIT_PARTNER_MAX = '50'
    jest.isolateModules(() => {
      jest.doMock('../src/mailer', () => ({ ...jest.requireActual('../src/mailer'), sendMail }))
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      app = require('../src/index').app
    })
  })
  afterAll(async () => {
    delete process.env.RATE_LIMIT_PARTNER_DAILY_MAX
    delete process.env.RATE_LIMIT_PARTNER_MAX
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    await require('@tsumind/db').prisma.$disconnect()
  })
  const gui = (body: object) => request(app).post('/api/identity/partner-inquiry').send(body)

  test('gửi tới hộp thư liên hệ, trả lời về người gửi', async () => {
    sendMail.mockReset().mockResolvedValue({ ok: true })
    const res = await gui({ ...ok, to: 'nan-nhan@x.vn' })
    expect(res.status).toBe(201)
    expect(res.body.code).toMatch(/^HT-/)
    const args = sendMail.mock.calls[0]
    expect(args[0]).toBe(process.env.MAIL_REPLY_TO || 'contact@tsumind.com')
    expect(args[5]).toBe('an@example.vn')
  })

  test('dữ liệu sai không gửi thư; gửi hỏng thì nói thật', async () => {
    sendMail.mockReset().mockResolvedValue({ ok: false, error: 'het han muc' })
    expect((await gui({ ...ok, topic: '' })).status).toBe(400)
    expect(sendMail).not.toHaveBeenCalled()
    const res = await gui(ok)
    expect(res.status).toBe(503)
    expect(JSON.stringify(res.body)).not.toContain('het han muc')
  })

  test('trần tổng: lượt sai không ăn vào phần, hết phần thì 429 và không gửi thư', async () => {
    sendMail.mockReset().mockResolvedValue({ ok: true })
    for (let i = 0; i < 5; i++) expect((await gui({ ...ok, topic: '' })).status).toBe(400)
    const ma: number[] = []
    for (let i = 0; i < 4; i++) ma.push((await gui(ok)).status)
    // Hai bài trên đã dùng 2 trong 3 lượt của trần thử.
    expect(ma).toEqual([201, 429, 429, 429])
    expect(sendMail).toHaveBeenCalledTimes(1)
  })
})
