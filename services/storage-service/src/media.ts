/**
 * Ảnh bài viết (UX3-e, SEC-05/ED-07): danh sách loại cho phép, trần kích thước, khoá object và kiểm magic bytes.
 *
 * Thuần hàm, không đụng S3/DB để test được không cần mạng. Tên loại và đuôi tệp đi CÙNG một bảng: khoá object do
 * máy chủ dựng từ bảng này, client không chọn được đuôi, nên không thể tải `.html` lên miền `media.`.
 */
import { randomBytes } from 'crypto'

/** Trần mỗi ảnh. Trình duyệt nén WebP cạnh dài <= 2000 px nên ảnh thật hiếm khi vượt 1 MB. */
export const MEDIA_MAX_BYTES = 5 * 1024 * 1024

/** Loại ảnh được ký ⇒ đuôi tệp. KHÔNG có SVG (chạy được script) và KHÔNG có loại tuỳ ý. */
export const MEDIA_TYPES: Readonly<Record<string, string>> = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

/** Số byte đầu cần đọc để nhận diện mọi loại trên (AVIF cần tới `ftypavif` ở byte 4-11, ta đọc dư). */
export const SNIFF_BYTES = 32

const ascii = (b: Uint8Array, from: number, s: string): boolean =>
  b.length >= from + s.length && s.split('').every((c, i) => b[from + i] === c.charCodeAt(0))

/** Loại ảnh thật suy ra từ byte đầu, hoặc null. Không tin `Content-Type` do client khai. */
export function sniffImage(head: Uint8Array): string | null {
  if (
    head.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => head[i] === v)
  ) {
    return 'image/png'
  }
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)
    return 'image/jpeg'
  if (ascii(head, 0, 'GIF87a') || ascii(head, 0, 'GIF89a')) return 'image/gif'
  if (ascii(head, 0, 'RIFF') && ascii(head, 8, 'WEBP')) return 'image/webp'
  if (ascii(head, 4, 'ftyp') && (ascii(head, 8, 'avif') || ascii(head, 8, 'avis')))
    return 'image/avif'
  return null
}

export type PresignCheck =
  | { ok: true; contentType: string; ext: string; size: number }
  | { ok: false; status: 400 | 413 | 415; code: string; error: string }

/** Kiểm đầu vào xin presign: loại nằm trong danh sách và `size` là số nguyên 1..MEDIA_MAX_BYTES. */
export function checkPresignInput(contentType: unknown, size: unknown): PresignCheck {
  const type = typeof contentType === 'string' ? contentType.trim().toLowerCase() : ''
  const ext = Object.prototype.hasOwnProperty.call(MEDIA_TYPES, type)
    ? MEDIA_TYPES[type]
    : undefined
  if (!ext) {
    return {
      ok: false,
      status: 415,
      code: 'unsupported_media_type',
      error: 'Chỉ nhận ảnh WebP, PNG, JPEG, GIF, AVIF',
    }
  }
  if (typeof size !== 'number' || !Number.isInteger(size) || size < 1) {
    return {
      ok: false,
      status: 400,
      code: 'size_required',
      error: 'Thiếu kích thước tệp (byte, số nguyên dương)',
    }
  }
  if (size > MEDIA_MAX_BYTES) {
    return {
      ok: false,
      status: 413,
      code: 'too_large',
      error: `Ảnh tối đa ${MEDIA_MAX_BYTES / 1024 / 1024} MB`,
    }
  }
  return { ok: true, contentType: type, ext, size }
}

/** `posts/<userId>/<yyyy>/<id ngẫu nhiên>.<đuôi>` - id ngẫu nhiên nên không đoán được và không bao giờ trùng. */
export function mediaKey(userId: string, ext: string, now: Date = new Date()): string {
  return `posts/${userId}/${now.getUTCFullYear()}/${randomBytes(12).toString('hex')}.${ext}`
}

/** Khoá có đúng là của `userId` và đúng khuôn do `mediaKey` cấp không (chặn xác nhận khoá của người khác). */
export function isOwnMediaKey(key: unknown, userId: string): key is string {
  if (typeof key !== 'string') return false
  const parts = key.split('/')
  if (parts.length !== 4) return false
  const [root, owner, year, leaf] = parts as [string, string, string, string]
  return (
    root === 'posts' &&
    owner === userId &&
    /^\d{4}$/.test(year) &&
    /^[0-9a-f]{24}\.(webp|png|jpg|gif|avif)$/.test(leaf)
  )
}

/** Loại ảnh theo đuôi của khoá (khoá đã qua `isOwnMediaKey`). */
export function typeOfKey(key: string): string | null {
  const ext = key.slice(key.lastIndexOf('.') + 1)
  return Object.keys(MEDIA_TYPES).find((t) => MEDIA_TYPES[t] === ext) ?? null
}
