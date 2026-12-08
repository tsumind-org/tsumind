/**
 * Chỉ mục slug trong bộ nhớ (hạn mức Neon, 08/12/2026).
 *
 * Vì sao cần: đo 6 giờ đầu sau deploy cache 404 (#530), crawler gọi 71 slug ĐÃ GỠ KHÁC NHAU (76 lượt) - cache 404
 * ở Worker chỉ đỡ lượt LẶP, còn lượt đầu của mỗi slug mới vẫn hỏi DB ⇒ Neon bị đánh thức ~10 phút một lần (26 lần
 * ngủ/5,8 giờ). Crawler còn nhớ hàng trăm slug thời Toà soạn nên lượt "đầu tiên" không cạn sớm.
 *
 * Cách làm: giữ tập slug của mọi hàng CHƯA xoá mềm của Post/Doc/Project. Slug KHÔNG có trong tập ⇒ route trả 404
 * `NOT_FOUND` ngay, không chạm DB. Slug CÓ trong tập ⇒ đi tiếp đường cũ (nháp/hẹn giờ/bỏ công bố vẫn do route
 * quyết), nên chỉ mục chỉ được phép THỪA, không được THIẾU.
 *
 * Giữ cho chỉ mục không thiếu:
 * - mọi request ghi của service (không phải GET/HEAD/OPTIONS) xoá chỉ mục khi xong - mọi đường thêm/khôi phục bài
 *   đều đi qua content-service (seed và script là ngoại lệ, xem dưới);
 * - bộ đếm thế hệ: lượt nạp bắt đầu TRƯỚC một lượt ghi không được lưu kết quả (nó có thể đã đọc trạng thái cũ);
 * - TTL 6 giờ: ghi ngoài service (seed, sửa tay DB) chậm tối đa 6 giờ. 🔴 Trong khoảng đó slug mới trả 404 và Worker
 *   cache 404 ấy 7 ngày (lib/slug404Cache.ts) - ghi ngoài service thì purge theo URL (docs/free-tier.md);
 * - nạp lỗi ⇒ trả `undefined` ⇒ route hỏi DB như cũ (không bao giờ đoán 404 khi không biết).
 * Một lượt nạp (ba truy vấn song song) phục vụ mọi slug tới hết TTL: tối đa ~4 lần đánh thức/ngày do TTL, thay vì
 * một lần cho mỗi slug lạ.
 */

export type SlugKind = 'post' | 'doc' | 'project'
export type SlugSets = Record<SlugKind, Set<string>>

export const SLUG_INDEX_TTL_MS = 6 * 60 * 60 * 1000

export type SlugIndex = {
  /** `false` = chắc chắn không có hàng chưa xoá mềm mang slug này; `true` = có, hoặc chưa biết (lỗi nạp). */
  mayExist(kind: SlugKind, slug: string): Promise<boolean>
  invalidate(): void
}

export function createSlugIndex(
  load: () => Promise<SlugSets>,
  opts: { ttlMs?: number; now?: () => number; onError?: (err: unknown) => void } = {}
): SlugIndex {
  const ttlMs = opts.ttlMs ?? SLUG_INDEX_TTL_MS
  const now = opts.now ?? Date.now
  let gen = 0
  let sets: SlugSets | undefined
  let loadedAt = 0
  let inflight: { gen: number; p: Promise<SlugSets | undefined> } | undefined

  async function current(): Promise<SlugSets | undefined> {
    if (sets && now() - loadedAt < ttlMs) return sets
    if (!inflight || inflight.gen !== gen) {
      const startGen = gen
      const p = load().then(
        (s) => {
          // Có lượt ghi xen giữa ⇒ kết quả có thể thiếu slug vừa thêm: dùng cho lượt này cũng không được.
          if (startGen !== gen) return undefined
          sets = s
          loadedAt = now()
          return s
        },
        (err) => {
          opts.onError?.(err)
          return undefined
        }
      )
      inflight = { gen: startGen, p }
      p.finally(() => {
        if (inflight?.p === p) inflight = undefined
      })
    }
    return inflight.p
  }

  return {
    async mayExist(kind, slug) {
      const s = await current()
      return s ? s[kind].has(slug) : true
    },
    invalidate() {
      gen++
      sets = undefined
    },
  }
}
