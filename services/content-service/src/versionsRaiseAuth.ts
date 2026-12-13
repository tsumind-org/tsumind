// VR1 (phiếu HD-0065): xác thực pipeline nâng `latest` bằng bí mật RIÊNG từng sản phẩm.
//
// Trước VR1 mọi repo giữ CÙNG một `VERSIONS_RAISE_TOKEN` ⇒ lộ ở một repo là nâng được `latest` của MỌI sản
// phẩm (kể cả nâng SỚM kênh chưa có bản - khoá người dùng mà không có gì để cập nhật, APP_INTEGRITY 2.1).
//
// `VERSIONS_RAISE_TOKENS`: các mục cách nhau bằng `;` hoặc khoảng trắng/xuống dòng, mỗi mục
//   <ma-san-pham>:<sha256 hex của bí mật>[:<kênh>,<kênh>...]
// Máy chủ CHỈ giữ băm (lộ biến môi trường không lộ bí mật). Có danh sách kênh ⇒ bí mật chỉ nâng được các
// kênh đó (403 `channel_not_allowed`). Mục sai định dạng kèm log lỗi - không làm sập backend vì một lỗi gõ;
// nếu mã sản phẩm đọc được thì sản phẩm đó bị VÔ HIỆU (không nhận bí mật nào, kể cả bí mật chung - fail closed).
//
// Bất biến (test `versionsRaiseAuth.test.ts`):
//  1. Sản phẩm ĐÃ có bí mật riêng thì bí mật chung KHÔNG còn nâng được nó - bán kính thu hẹp ngay khi chuyển.
//  2. Bí mật của sản phẩm B không bao giờ khớp sản phẩm A (tra theo `<sp>` của URL, không theo bí mật).
//  3. Bí mật chung chỉ nhận trước `LEGACY_UNTIL` (hằng trong mã: lùi hạn phải qua PR), mỗi lượt dùng được đánh
//     dấu `legacy` để người gọi ghi cảnh báo kiểm toán.
//  4. Bí mật trình lên < 32 byte hoặc > 512 byte ⇒ từ chối trước khi băm; so sánh thời gian hằng.
import { createHash, timingSafeEqual } from 'crypto'
import { CHANNEL_RE, PRODUCT_RE } from './versionsManifest'

export type RaiseEntry = { hash: Buffer; channels: readonly string[] | null }
export type RaiseConfig = {
  perProduct: ReadonlyMap<string, RaiseEntry>
  legacy: string
  errors: readonly string[]
}
export type RaiseCheck =
  | { ok: true; actor: string; legacy: boolean }
  | { ok: false; status: 401 | 403 | 503; error: string }

/** Hạn cuối nhận bí mật chung `VERSIONS_RAISE_TOKEN` (00:00 giờ Việt Nam). Sau hạn: gỡ biến + nhánh này. */
export const LEGACY_UNTIL = Date.parse('2027-01-15T00:00:00+07:00')
export const LEGACY_UNTIL_LABEL = '15/01/2027'
export const MIN_SECRET = 32
const MAX_SECRET = 512
const HEX64 = /^[0-9a-f]{64}$/

const sha256 = (s: string): Buffer => createHash('sha256').update(s, 'utf8').digest()

export function parseRaiseConfig(perProductRaw: string, legacyRaw: string): RaiseConfig {
  const perProduct = new Map<string, RaiseEntry>()
  const errors: string[] = []
  for (const item of (perProductRaw || '').split(/[;\s]+/).filter(Boolean)) {
    const parts = item.split(':')
    const [product = '', hex = '', chans = ''] = parts
    // Thông báo lỗi chỉ mang mã sản phẩm + vị trí - KHÔNG mang băm hay phần còn lại của mục.
    if (!PRODUCT_RE.test(product)) {
      errors.push('(mã sản phẩm sai): sai định dạng <sp>:<sha256>[:<kênh>,...] - bỏ mục')
      continue
    }
    // Mã sản phẩm hợp lệ nhưng phần còn lại sai ⇒ VÔ HIỆU sản phẩm đó thay vì bỏ mục: bỏ mục là để sản phẩm
    // quay về nhận bí mật chung - trái bất biến 1 chỉ vì một lỗi gõ.
    const voHieu = (why: string) => {
      errors.push(`${product}: ${why} - vô hiệu sản phẩm này`)
      perProduct.set(product, { hash: Buffer.alloc(0), channels: [] })
    }
    if (parts.length < 2 || parts.length > 3) {
      voHieu('sai định dạng <sp>:<sha256>[:<kênh>,...]')
      continue
    }
    if (!HEX64.test(hex)) {
      voHieu('băm phải là 64 ký tự hex thường')
      continue
    }
    let channels: string[] | null = null
    if (parts.length === 3) {
      channels = chans.split(',').filter(Boolean)
      if (!channels.length || !channels.every((c) => CHANNEL_RE.test(c))) {
        voHieu('danh sách kênh sai')
        continue
      }
    }
    if (perProduct.has(product)) {
      // Hai mục cùng sản phẩm = cấu hình mơ hồ ⇒ bỏ CẢ HAI (fail closed), không đoán mục nào đúng.
      voHieu('khai hai lần')
      continue
    }
    perProduct.set(product, { hash: Buffer.from(hex, 'hex'), channels })
  }
  return { perProduct, legacy: legacyRaw || '', errors }
}

const legacyActive = (cfg: RaiseConfig, now: number) =>
  cfg.legacy.length >= MIN_SECRET && now < LEGACY_UNTIL

/** Đường pipeline có bật được không (false ⇒ 503 như trước VR1). */
export function raiseConfigured(cfg: RaiseConfig, now = Date.now()): boolean {
  return cfg.perProduct.size > 0 || legacyActive(cfg, now)
}

export function checkRaiseToken(
  cfg: RaiseConfig,
  product: string,
  channel: string,
  got: unknown,
  now = Date.now()
): RaiseCheck {
  if (!raiseConfigured(cfg, now)) {
    return { ok: false, status: 503, error: 'VERSIONS_RAISE_TOKENS chưa cấu hình' }
  }
  const bad = { ok: false as const, status: 401 as const, error: 'invalid_versions_token' }
  if (typeof got !== 'string' || got.length < MIN_SECRET || got.length > MAX_SECRET) return bad
  const h = sha256(got)

  const entry = cfg.perProduct.get(product)
  if (entry) {
    // Mục bị vô hiệu (khai trùng) có hash rỗng ⇒ không bao giờ khớp.
    if (entry.hash.length !== h.length || !timingSafeEqual(entry.hash, h)) return bad
    if (entry.channels && !entry.channels.includes(channel)) {
      return { ok: false, status: 403, error: 'channel_not_allowed' }
    }
    return { ok: true, actor: `pipeline:${product}`, legacy: false }
  }

  if (!legacyActive(cfg, now)) return bad
  if (!timingSafeEqual(sha256(cfg.legacy), h)) return bad
  return { ok: true, actor: 'pipeline-chung', legacy: true }
}
