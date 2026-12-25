// Ứng dụng đã bỏ hẳn tài khoản TsuMIND (phiếu XD-0017, HD-0273): ngừng nhận đăng nhập và xoá dữ liệu gắn với nó.
//
// Trước `retireAt` mọi thứ giữ nguyên để người dùng kịp đọc thông báo (`/privacy`, trang "Ứng dụng kết nối") và tải dữ
// liệu. Ngày này cũng nằm ở `apps/frontend-main/lib/retiredApps.ts`; test ở đó bắt hai nơi lệch nhau.
// Chỉ xoá phần gắn với ứng dụng: tài khoản, phiên và quyền của ứng dụng khác không bị chạm.
import { prisma } from '@tsumind/db'

export const RETIRED_CLIENTS: Readonly<Record<string, { retireAt: string }>> = {
  tsudisk: { retireAt: '2027-01-25T00:00:00+07:00' },
  sounddb: { retireAt: '2027-01-25T00:00:00+07:00' },
}

export function isRetired(clientId: string, now: Date = new Date()): boolean {
  if (!Object.prototype.hasOwnProperty.call(RETIRED_CLIENTS, clientId)) return false
  return now.getTime() >= Date.parse(RETIRED_CLIENTS[clientId]!.retireAt)
}

/** Xoá quyền, token, mã cài đặt và dấu "đã từng cấp quyền" của MỘT ứng dụng. Chạy lại không sao: lượt sau trả 0. */
export async function purgeRetiredClient(
  clientId: string,
  now: Date = new Date()
): Promise<number> {
  if (!isRetired(clientId, now)) return 0
  return prisma.$transaction(async (tx) => {
    const tokens = await tx.oidcPayload.deleteMany({
      where: { payload: { path: ['clientId'], equals: clientId } },
    })
    const installs = await tx.appInstallation.deleteMany({ where: { clientId } })
    const subjects = await tx.rpSubject.deleteMany({ where: { clientId } })
    const off = await tx.oAuthClient.updateMany({
      where: { id: clientId, disabledAt: null },
      data: { disabledAt: now },
    })
    const n = tokens.count + installs.count + subjects.count
    // Chỉ ghi số lượng: nhật ký xoá không được giữ lại chính dữ liệu vừa xoá.
    if (n + off.count > 0) {
      await tx.trustAuditLog.create({
        data: {
          actorId: 'system',
          actorName: 'system',
          action: 'oauth_client.retire',
          targetType: 'OAuthClient',
          targetId: clientId,
          note: `ngừng tài khoản: xoá ${tokens.count} quyền và token, ${installs.count} mã cài đặt, ${subjects.count} dấu cấp quyền`,
        },
      })
    }
    return n
  })
}

export async function purgeRetiredClients(now: Date = new Date()): Promise<number> {
  let n = 0
  for (const id of Object.keys(RETIRED_CLIENTS)) n += await purgeRetiredClient(id, now)
  if (n) console.log(`[tai-khoan] đã xoá ${n} dòng của ứng dụng đã bỏ tài khoản`)
  return n
}
