// "Tải dữ liệu của tôi" (UX3 P8, /privacy "Quyền yêu cầu cung cấp"): gom dữ liệu cá nhân của MỘT tài khoản.
//
// Mỗi bảng khai TƯỜNG MINH từng cột, không dùng phép trải: cột bí mật thêm vào model sau này không tự lọt vào tệp. Không bao
// giờ có băm mật khẩu, bí mật TOTP, mã dự phòng, khoá passkey, token hay băm IP. Người điều hành là người thứ ba, nên chỉ
// ghi `byAdmin`, không ghi tên.
import { prisma } from '@tsumind/db'
import { listConnectedApps } from './connectedApps'

export const EXPORT_FORMAT = 'tsumind-account-export'

export async function buildAccountExport(userId: string, now: Date = new Date()) {
  const [user, events, posts, files, reports, apps] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        username: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        profilePublic: true,
        profileWebsite: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        emailVerifiedAt: true,
        deactivatedAt: true,
        deletionScheduledAt: true,
        lastLoginAt: true,
        lastLoginIp: true,
        lastLoginCountry: true,
        lastLoginMethod: true,
        suspendedAt: true,
        suspendedReason: true,
        oauthAccounts: {
          select: { provider: true, providerAccountId: true, handle: true, createdAt: true },
        },
        consents: {
          orderBy: { createdAt: 'desc' },
          select: { termsVersion: true, privacyVersion: true, method: true, createdAt: true },
        },
        passkeys: { select: { label: true, createdAt: true, lastUsedAt: true } },
        totp: { select: { confirmedAt: true } },
        // KHÔNG có `destination`: OWNER gõ tuỳ ý, có thể là hộp thư của người khác.
        emailAliases: { select: { localPart: true, enabled: true, createdAt: true } },
        appInstallations: {
          select: { clientId: true, platform: true, firstSeenAt: true, lastSeenAt: true },
        },
      },
    }),
    prisma.securityEvent.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        type: true,
        ip: true,
        country: true,
        userAgent: true,
        note: true,
        actorId: true,
        createdAt: true,
      },
    }),
    prisma.post.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'desc' },
      select: {
        slug: true,
        title: true,
        excerpt: true,
        contentMd: true,
        metaDescription: true,
        references: true,
        tags: true,
        status: true,
        coverImageUrl: true,
        createdAt: true,
        updatedAt: true,
        publishedAt: true,
        deletedAt: true,
      },
    }),
    prisma.fileObject.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: 'desc' },
      select: { fileName: true, contentType: true, size: true, createdAt: true },
    }),
    prisma.contentReport.findMany({
      where: { reporterId: userId },
      orderBy: { createdAt: 'desc' },
      select: {
        code: true,
        targetType: true,
        targetSlug: true,
        targetTitle: true,
        reason: true,
        detail: true,
        evidenceUrl: true,
        contactEmail: true,
        status: true,
        createdAt: true,
      },
    }),
    listConnectedApps(userId, now),
  ])
  if (!user) return null

  const { oauthAccounts, passkeys, totp, emailAliases, appInstallations, consents, ...profile } =
    user
  return {
    format: EXPORT_FORMAT,
    version: 1,
    exportedAt: now.toISOString(),
    profile,
    signInMethods: {
      linkedAccounts: oauthAccounts,
      passkeys,
      totpEnabledAt: totp?.confirmedAt ?? null,
    },
    consents,
    emailAliases,
    connectedApps: apps.map((a) => ({
      name: a.name,
      scopes: a.scopes,
      lastGrantedAt: a.lastGrantedAt,
    })),
    appInstallations,
    securityEvents: events.map(({ actorId, ...e }) => ({ ...e, byAdmin: actorId != null })),
    posts,
    files,
    reports,
  }
}
