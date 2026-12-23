/**
 * Biểu mẫu "Liên hệ hợp tác" của tsumind.com: kiểm dữ liệu rồi gửi MỘT thư tới hộp thư liên hệ.
 *
 * Nằm ở auth-service vì đây là nơi duy nhất gửi thư. Không ghi DB: thông tin người gửi chỉ có trong hộp thư (ghi ở
 * /privacy). Người nhận CỐ ĐỊNH, không lấy từ yêu cầu - nếu không thì đây thành chỗ gửi thư rác hộ người khác.
 */
import { randomInt } from 'crypto'
import { esc } from './mailer'

export const PARTNER_TOPICS: Record<string, string> = {
  BAN_QUYEN: 'Đăng ký bản quyền, cấp phép sử dụng',
  TICH_HOP: 'Tích hợp vào sản phẩm, hệ thống',
  TRIEN_KHAI: 'Triển khai cho tổ chức',
  PHAN_PHOI: 'Phân phối, giới thiệu',
  KHAC: 'Nội dung khác',
}

export type PartnerInquiry = {
  product: string
  topic: string
  name: string
  organization: string
  email: string
  phone: string
  message: string
}

const EMAIL_RE = /^[^\s@<>,;"]{1,64}@[^\s@<>,;".]+(\.[^\s@<>,;".]+)+$/

/** Bỏ ký tự điều khiển và khoảng trắng đầu cuối; `multiline` giữ xuống dòng. */
function clean(v: unknown, multiline = false): string {
  if (typeof v !== 'string') return ''
  return Array.from(v.replace(/\r\n?/g, '\n'))
    .filter((ch) => {
      const c = ch.charCodeAt(0)
      return (multiline && c === 10) || (c >= 32 && c !== 127)
    })
    .join('')
    .trim()
}

export function parsePartnerInquiry(
  body: unknown
): { ok: true; value: PartnerInquiry } | { ok: false; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const v: PartnerInquiry = {
    product: clean(b.product) || 'Toàn hệ sinh thái TsuMIND',
    topic: clean(b.topic),
    name: clean(b.name),
    organization: clean(b.organization),
    email: clean(b.email).toLowerCase(),
    phone: clean(b.phone),
    message: clean(b.message, true),
  }
  const bad = (error: string) => ({ ok: false as const, error })
  if (!Object.keys(PARTNER_TOPICS).includes(v.topic)) return bad('Hãy chọn nhu cầu hợp tác')
  if (v.name.length < 2 || v.name.length > 120) return bad('Họ và tên cần từ 2 tới 120 ký tự')
  if (v.email.length > 200 || !EMAIL_RE.test(v.email)) return bad('Email không hợp lệ')
  if (v.product.length > 120) return bad('Sản phẩm không hợp lệ')
  if (v.organization.length > 200) return bad('Tên tổ chức tối đa 200 ký tự')
  if (v.phone && !/^[0-9+(). -]{6,30}$/.test(v.phone)) return bad('Số điện thoại không hợp lệ')
  if (v.message.length < 20 || v.message.length > 3000)
    return bad('Nội dung cần từ 20 tới 3000 ký tự')
  if (b.consent !== true) return bad('Hãy đồng ý để TsuMIND dùng thông tin này để trả lời')
  return { ok: true, value: v }
}

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const newInquiryCode = (): string =>
  `HT-${Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('')}`

export function partnerInquiryHtml(v: PartnerInquiry, code: string): string {
  const rows: [string, string][] = [
    ['Mã đề nghị', code],
    ['Sản phẩm', v.product],
    ['Nhu cầu', PARTNER_TOPICS[v.topic] ?? v.topic],
    ['Họ và tên', v.name],
    ['Tổ chức', v.organization || '(không ghi)'],
    ['Email', v.email],
    ['Điện thoại', v.phone || '(không ghi)'],
  ]
  return [
    '<p>Có đề nghị hợp tác mới gửi từ tsumind.com. Bấm Trả lời để viết thẳng cho người gửi.</p>',
    ...rows.map(([k, x]) => `<p><strong>${k}:</strong> ${esc(x)}</p>`),
    `<p><strong>Nội dung:</strong><br>${esc(v.message).replace(/\n/g, '<br>')}</p>`,
  ].join('\n')
}
