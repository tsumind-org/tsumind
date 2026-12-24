// Xoá hẳn tài khoản đã quá hạn hẹn xoá (30 ngày) mà chủ không quay lại.
//
// Trước 24/12/2026 việc xoá chỉ chạy khi CHÍNH người đó đăng nhập lại, nên người đi hẳn thì dữ liệu nằm mãi, trái với
// `/privacy`. Đi nhờ lượt đăng nhập của người khác (Neon đang thức sẵn), không thêm cron chạm DB (docs/free-tier.md).
import { prisma } from '@tsumind/db'
import { deleteRule } from './cloudflareEmail'
import { purgeRetiredClients } from './retiredClients'

const PURGE_EVERY_MS = 60 * 60 * 1000
const BATCH = 50
let lastPurge = 0

/** Giữ nhật ký bảo mật của tài khoản 90 ngày (`/privacy`). */
export const SECURITY_EVENT_RETENTION_MS = 90 * 24 * 60 * 60 * 1000

/**
 * Nhật ký thao tác quản trị (TrustAuditLog) giữ 24 tháng (`/privacy`; AUTH_AND_ACCOUNT 9.2 đòi tối thiểu 12). Trigger ở
 * migration 20261225120000 dùng cùng mốc: đổi ở đây mà không đổi ở đó thì lệnh xoá bị chặn.
 */
export const ADMIN_AUDIT_RETENTION_MS = 730 * 24 * 60 * 60 * 1000

const dueAt = (now: Date) => ({
  deletionScheduledAt: { lte: now },
  role: { not: 'OWNER' as const },
})

/**
 * Xoá MỘT tài khoản nếu nó vẫn quá hạn. `false` = không còn quá hạn (vừa huỷ hẹn) hoặc đã xoá rồi; hỏng thì NÉM.
 * Điều kiện nằm NGAY trong lệnh xoá nên người vừa đăng nhập để huỷ hẹn không bị xoá nhầm.
 */
export async function purgeExpiredAccount(id: string, now: Date = new Date()): Promise<boolean> {
  const aliases = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findFirst({
      where: { id, ...dueAt(now) },
      select: { deletionScheduledAt: true },
    })
    if (!user) return null
    const owned = await tx.emailAlias.findMany({
      where: { userId: id },
      select: { id: true, cfRuleId: true },
    })
    if (!(await tx.user.deleteMany({ where: { id, ...dueAt(now) } })).count) return null
    // SecurityEvent bị xoá theo tài khoản: dòng này là bằng chứng duy nhất còn lại. Chỉ mã và mốc, không tên hay email.
    await tx.trustAuditLog.create({
      data: {
        actorId: 'system',
        actorName: 'system',
        action: 'user.purge',
        targetType: 'User',
        targetId: id,
        note: `quá hạn hẹn xoá ${user.deletionScheduledAt?.toISOString()}`,
      },
    })
    return owned
  })
  if (!aliases) return false
  // Bí danh thư chỉ bị bỏ chủ theo khoá ngoại; quy tắc ở Cloudflare vẫn chuyển thư tới hộp riêng của người đã xoá.
  for (const a of aliases) {
    try {
      if (a.cfRuleId) await deleteRule(a.cfRuleId)
      await prisma.emailAlias.deleteMany({ where: { id: a.id } })
    } catch (e) {
      // GIỮ hàng: xoá đi thì quy tắc còn sống mà không ai biết. OWNER thấy bí danh không chủ và xoá tay.
      console.error(
        '[tai-khoan] gỡ bí danh thư hỏng, cần xoá tay:',
        a.id,
        e instanceof Error ? e.name : e
      )
    }
  }
  return true
}

/** Trả số tài khoản đã xoá. OWNER không bao giờ bị xoá ở đây. */
export async function purgeExpiredAccounts(now: Date = new Date()): Promise<number> {
  const rows = await prisma.user.findMany({
    where: dueAt(now),
    select: { id: true },
    orderBy: { deletionScheduledAt: 'asc' },
    take: BATCH,
  })
  let n = 0
  for (const { id } of rows) {
    try {
      if (await purgeExpiredAccount(id, now)) n++
    } catch (e) {
      // Dữ liệu liên kết chặn xoá một tài khoản thì không được chặn các tài khoản còn lại.
      console.error('[tai-khoan] xoá tài khoản quá hạn hỏng:', id, e instanceof Error ? e.name : e)
    }
  }
  if (n) console.log(`[tai-khoan] đã xoá ${n} tài khoản quá hạn hẹn xoá`)
  return n
}

/**
 * Xoá nhật ký bảo mật quá 90 ngày của MỌI tài khoản. `logSecurity` chỉ dọn cho tài khoản vừa có sự kiện, nên trước
 * 25/12/2026 tài khoản bỏ không thì IP và lịch sử đăng nhập nằm lại vô hạn.
 */
export async function purgeOldSecurityEvents(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.securityEvent.deleteMany({
    where: { createdAt: { lt: new Date(now.getTime() - SECURITY_EVENT_RETENTION_MS) } },
  })
  if (count) console.log(`[tai-khoan] đã xoá ${count} dòng nhật ký bảo mật quá 90 ngày`)
  return count
}

/** Xoá theo thời gian nên luôn cắt trọn ĐẦU chuỗi băm: phần còn lại vẫn kiểm được (`kiemChuoiNhatKy`). */
export async function purgeOldAdminAudit(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.trustAuditLog.deleteMany({
    where: { createdAt: { lt: new Date(now.getTime() - ADMIN_AUDIT_RETENTION_MS) } },
  })
  if (count) console.log(`[tai-khoan] đã xoá ${count} dòng nhật ký quản trị quá 24 tháng`)
  return count
}

/** Tối đa một lần mỗi giờ, không chờ. Tắt trong test: các tệp test chạy song song trên cùng một DB. */
export function purgeAccountsSometimes(now = Date.now()): void {
  if (process.env.NODE_ENV === 'test' || now - lastPurge < PURGE_EVERY_MS) return
  lastPurge = now
  purgeExpiredAccounts().catch((e: unknown) =>
    console.error('[tai-khoan] dọn tài khoản quá hạn hỏng:', e instanceof Error ? e.name : e)
  )
  purgeOldSecurityEvents().catch((e: unknown) =>
    console.error('[tai-khoan] dọn nhật ký bảo mật hỏng:', e instanceof Error ? e.name : e)
  )
  purgeOldAdminAudit().catch((e: unknown) =>
    console.error('[tai-khoan] dọn nhật ký quản trị hỏng:', e instanceof Error ? e.name : e)
  )
  purgeRetiredClients().catch((e: unknown) =>
    console.error('[tai-khoan] dọn ứng dụng đã bỏ tài khoản hỏng:', e instanceof Error ? e.name : e)
  )
}
