// UX3-a 5.3b (TDD v2 ST-06): "Ứng dụng kết nối" - app OIDC mà chính chủ đã cho phép đăng nhập
// bằng tài khoản TsuMIND, và thu hồi quyền đó.
//
// Grant nằm ở `OidcPayload` (type `Grant`, payload `{ accountId, clientId, openid.scope, iat }`).
// `interactionFinish` tạo MỘT Grant MỚI mỗi lần đồng ý, nên một app thường có nhiều Grant: danh
// sách GỘP theo `clientId` và thu hồi xoá TRỌN các Grant của app đó - thu hồi từng Grant thì lần
// đăng nhập cũ hơn vẫn còn refresh token sống, người dùng tưởng đã cắt mà app vẫn vào được.
//
// Thu hồi = xoá Grant + MỌI dòng mang `grantId` của nó (AccessToken, RefreshToken,
// AuthorizationCode...) - đúng việc `PrismaAdapter.revokeByGrantId` làm khi chính thư viện thu hồi.
// `RpSubject` CỐ Ý giữ: nó ghi "đã TỪNG cấp quyền" cho kênh trạng thái (ADR-0004), không phải quyền.
import { prisma } from '@tsumind/db'

export type ConnectedApp = {
  clientId: string
  name: string
  scopes: string[]
  /** Lần đồng ý gần nhất (ISO) - null nếu Grant không mang `iat`. */
  lastGrantedAt: string | null
  /** Số lần đồng ý còn hiệu lực - chỉ để hiển thị, không phải bảo mật. */
  grants: number
}

/** Trần số Grant đọc mỗi lượt: tài khoản bình thường có vài chục; trần chặn một truy vấn không đáy. */
export const MAX_GRANTS = 500

type GrantPayload = {
  accountId?: unknown
  clientId?: unknown
  iat?: unknown
  openid?: { scope?: unknown }
}

const liveGrantsWhere = (userId: string, now: Date, clientId?: string) => ({
  type: 'Grant',
  AND: [
    { payload: { path: ['accountId'], equals: userId } },
    ...(clientId ? [{ payload: { path: ['clientId'], equals: clientId } }] : []),
  ],
  OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
})

export async function listConnectedApps(userId: string, now = new Date()): Promise<ConnectedApp[]> {
  const rows = await prisma.oidcPayload.findMany({
    where: liveGrantsWhere(userId, now),
    select: { payload: true },
    take: MAX_GRANTS,
  })
  const byClient = new Map<string, { scopes: Set<string>; last: number; grants: number }>()
  for (const r of rows) {
    const p = (r.payload ?? {}) as GrantPayload
    // Kiểm lại ở tầng ứng dụng: bộ lọc JSON của truy vấn là lớp một, không phải lớp duy nhất.
    if (p.accountId !== userId || typeof p.clientId !== 'string' || !p.clientId) continue
    const cur = byClient.get(p.clientId) ?? { scopes: new Set<string>(), last: 0, grants: 0 }
    for (const s of String(p.openid?.scope ?? '').split(' ')) if (s) cur.scopes.add(s)
    if (typeof p.iat === 'number' && p.iat * 1000 > cur.last) cur.last = p.iat * 1000
    cur.grants += 1
    byClient.set(p.clientId, cur)
  }
  if (byClient.size === 0) return []
  const clients = await prisma.oAuthClient.findMany({
    where: { id: { in: [...byClient.keys()] } },
    select: { id: true, name: true },
  })
  const names = new Map(clients.map((c) => [c.id, c.name]))
  return [...byClient.entries()]
    .map(([clientId, v]) => ({
      clientId,
      // App đã bị gỡ khỏi bảng client: vẫn liệt kê (Grant còn đó) để người dùng thu hồi được.
      name: names.get(clientId) ?? clientId,
      scopes: [...v.scopes].sort(),
      lastGrantedAt: v.last ? new Date(v.last).toISOString() : null,
      grants: v.grants,
    }))
    .sort((a, b) => (b.lastGrantedAt ?? '').localeCompare(a.lastGrantedAt ?? ''))
}

/** `clientId` hợp lệ về hình thức - chặn chuỗi rác trước khi nó vào bộ lọc JSON. */
export const isClientId = (v: unknown): v is string =>
  typeof v === 'string' && /^[A-Za-z0-9._:-]{1,128}$/.test(v)

/**
 * Thu hồi MỌI Grant còn hạn của `userId` cho `clientId`. Trả số Grant đã thu hồi (0 = không có gì
 * để thu hồi - route trả 404, không tiết lộ app tồn tại hay không).
 */
export async function revokeConnectedApp(
  userId: string,
  clientId: string,
  now = new Date()
): Promise<number> {
  // Lặp theo lô tới khi hết: dừng ở lô đầu thì phần Grant dư (> MAX_GRANTS) vẫn sống trong khi route báo thành công.
  // Trần số lô chặn vòng lặp không đáy nếu xoá thất bại im lặng.
  let total = 0
  for (let round = 0; round < 50; round++) {
    const grants = await prisma.oidcPayload.findMany({
      where: liveGrantsWhere(userId, now, clientId),
      select: { id: true, payload: true },
      take: MAX_GRANTS,
    })
    const ids = grants
      .filter((g) => {
        const p = (g.payload ?? {}) as GrantPayload
        return p.accountId === userId && p.clientId === clientId
      })
      .map((g) => g.id)
    if (ids.length === 0) break
    await prisma.$transaction([
      prisma.oidcPayload.deleteMany({ where: { grantId: { in: ids } } }),
      prisma.oidcPayload.deleteMany({ where: { type: 'Grant', id: { in: ids } } }),
    ])
    total += ids.length
    if (grants.length < MAX_GRANTS) break
  }
  return total
}
