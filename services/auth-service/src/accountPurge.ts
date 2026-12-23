// Xoá hẳn tài khoản đã quá hạn hẹn xoá (30 ngày) mà chủ không quay lại.
//
// Trước 24/12/2026 việc xoá chỉ chạy khi CHÍNH người đó đăng nhập lại, nên người đi hẳn thì dữ liệu nằm mãi, trái với
// `/privacy`. Đi nhờ lượt đăng nhập của người khác (Neon đang thức sẵn), không thêm cron chạm DB (docs/free-tier.md).
import { prisma } from '@tsumind/db'

const PURGE_EVERY_MS = 60 * 60 * 1000
const BATCH = 50
let lastPurge = 0

/** Trả số tài khoản đã xoá. OWNER không bao giờ bị xoá ở đây. */
export async function purgeExpiredAccounts(now: Date = new Date()): Promise<number> {
  const due = { deletionScheduledAt: { lte: now }, role: { not: 'OWNER' as const } }
  const rows = await prisma.user.findMany({
    where: due,
    select: { id: true },
    orderBy: { deletionScheduledAt: 'asc' },
    take: BATCH,
  })
  let n = 0
  for (const { id } of rows) {
    try {
      // Kiểm lại điều kiện NGAY trong lệnh xoá: người đó có thể vừa đăng nhập và huỷ hẹn.
      n += (await prisma.user.deleteMany({ where: { id, ...due } })).count
    } catch (e) {
      // Dữ liệu liên kết chặn xoá một tài khoản thì không được chặn các tài khoản còn lại.
      console.error('[tai-khoan] xoá tài khoản quá hạn hỏng:', id, e instanceof Error ? e.name : e)
    }
  }
  if (n) console.log(`[tai-khoan] đã xoá ${n} tài khoản quá hạn hẹn xoá`)
  return n
}

/** Tối đa một lần mỗi giờ, không chờ. Tắt trong test: các tệp test chạy song song trên cùng một DB. */
export function purgeAccountsSometimes(now = Date.now()): void {
  if (process.env.NODE_ENV === 'test' || now - lastPurge < PURGE_EVERY_MS) return
  lastPurge = now
  purgeExpiredAccounts().catch((e: unknown) =>
    console.error('[tai-khoan] dọn tài khoản quá hạn hỏng:', e instanceof Error ? e.name : e)
  )
}
