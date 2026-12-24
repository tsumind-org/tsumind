// Chỉ mục slug (hạn mức Neon 08/12/2026) - module thuần, không DB. Bất biến: chỉ mục được THỪA, không được THIẾU.
import { createSlugIndex } from '../src/slugIndex'

const sets = (rows: string[] = []) => new Set(rows)

test('slug có trong tập ⇒ true, không có ⇒ false', async () => {
  const idx = createSlugIndex(async () => sets(['a']))
  expect(await idx.mayExist('a')).toBe(true)
  expect(await idx.mayExist('du-an-da-go')).toBe(false)
})

test('nạp một lần cho nhiều lượt đọc, kể cả lượt đồng thời', async () => {
  const load = jest.fn(async () => sets(['a']))
  const idx = createSlugIndex(load)
  await Promise.all([idx.mayExist('x'), idx.mayExist('y'), idx.mayExist('z')])
  await idx.mayExist('a')
  expect(load).toHaveBeenCalledTimes(1)
})

test('hết TTL ⇒ nạp lại', async () => {
  let t = 0
  const load = jest.fn(async () => sets())
  const idx = createSlugIndex(load, { ttlMs: 1000, now: () => t })
  await idx.mayExist('x')
  t = 999
  await idx.mayExist('x')
  expect(load).toHaveBeenCalledTimes(1)
  t = 1000
  await idx.mayExist('x')
  expect(load).toHaveBeenCalledTimes(2)
})

test('invalidate ⇒ lượt sau thấy slug mới', async () => {
  let rows = ['a']
  const idx = createSlugIndex(async () => sets(rows))
  expect(await idx.mayExist('moi')).toBe(false)
  rows = ['a', 'moi']
  idx.invalidate()
  expect(await idx.mayExist('moi')).toBe(true)
})

test('nạp lỗi ⇒ true (hỏi DB như cũ), không cache lỗi', async () => {
  const onError = jest.fn()
  let fail = true
  const idx = createSlugIndex(
    async () => {
      if (fail) throw new Error('neon ngủ quá lâu')
      return sets()
    },
    { onError }
  )
  expect(await idx.mayExist('x')).toBe(true)
  expect(onError).toHaveBeenCalledTimes(1)
  fail = false
  expect(await idx.mayExist('x')).toBe(false)
})

test('🔴 lượt nạp bắt đầu TRƯỚC một lượt ghi không được lưu (có thể thiếu slug vừa thêm)', async () => {
  let rows = ['a']
  let release!: () => void
  const gate = new Promise<void>((r) => (release = r))
  let calls = 0
  const idx = createSlugIndex(async () => {
    calls++
    const snapshot = [...rows] // đọc trạng thái TRƯỚC lượt ghi
    if (calls === 1) await gate
    return sets(snapshot)
  })
  const pending = idx.mayExist('moi')
  rows = ['a', 'moi'] // lượt ghi commit
  idx.invalidate()
  release()
  // Lượt đang chờ không biết gì hơn ⇒ phải trả "có thể có" chứ không 404.
  expect(await pending).toBe(true)
  // Lượt sau nạp mới, thấy slug vừa thêm.
  expect(await idx.mayExist('moi')).toBe(true)
  expect(calls).toBe(2)
})
