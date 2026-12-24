// Bằng chứng đồng ý Điều khoản và Chính sách quyền riêng tư (AUTH_AND_ACCOUNT 13.4, NĐ 356/2025 Điều 6).
import { prisma } from '@tsumind/db'

const METHODS = new Set(['google', 'github', 'passkey', 'qr', 'credentials'])
const DAY_MS = 24 * 60 * 60 * 1000

export type Consent = { termsVersion: string; privacyVersion: string; method: string }

/** Ngày có thật, dạng YYYY-MM-DD, không ở tương lai (nới 1 ngày: văn bản ghi ngày theo giờ Việt Nam). */
function isVersion(v: unknown, now: number): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const t = Date.parse(`${v}T00:00:00Z`)
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(v) && t <= now + DAY_MS
}

export function parseConsent(body: unknown, now = Date.now()): Consent | null {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const { termsVersion, privacyVersion, method } = b
  if (!isVersion(termsVersion, now) || !isVersion(privacyVersion, now)) return null
  if (typeof method !== 'string' || !METHODS.has(method)) return null
  return { termsVersion, privacyVersion, method }
}

/** Giữ lượt đầu tiên của mỗi cặp phiên bản; các lần đăng nhập sau không ghi thêm. */
export async function recordConsent(userId: string, c: Consent): Promise<void> {
  await prisma.userConsent.createMany({ data: [{ userId, ...c }], skipDuplicates: true })
}
