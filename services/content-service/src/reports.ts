// BCND (ADR-0009 của repo): báo cáo nội dung.
//
//   POST  /api/reports              công khai (xác thực tuỳ chọn): người đọc báo cáo một nội dung công khai
//   GET   /api/admin/reports        MODERATOR+ (DB + 2FA): danh sách lọc/phân trang + đếm theo trạng thái
//   GET   /api/admin/reports/:id    chi tiết + lịch sử sự kiện
//   PATCH /api/admin/reports/:id    đổi trạng thái (bắt buộc ghi chú khi đóng), ghi `ContentReportEvent`
//
// Bất biến: Turnstile kiểm Ở MÁY CHỦ; đích PHẢI tồn tại và đang công khai; KHÔNG lưu IP thô (chỉ HMAC có muối theo
// ngày); chuỗi bị cắt + kiểm độ dài; báo cáo đã đóng bị xoá sau 180 ngày (`purgeClosedReports`).
import { createHmac, randomBytes, randomInt } from 'crypto'
import { Router } from 'express'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { prisma } from '@tsumind/db'
import { Prisma } from '@prisma/client'
import type { User } from '@prisma/client'
import { internalTokenMatches, lookupUser, turnstileBlocks, verifyTurnstile } from '@tsumind/auth'
import { createRateLimit, peerIp } from '@tsumind/ratelimit'
import { ECO_APP_NAMES, pageMeta, parsePaging } from '@tsumind/types'

export const REPORT_TARGETS = ['POST', 'DOC', 'PROJECT', 'APP', 'PROFILE'] as const
export const REPORT_REASONS = [
  'SPAM',
  'SAI_SU_THAT',
  'VI_PHAM_BAN_QUYEN',
  'NOI_DUNG_DOC_HAI',
  'LUA_DAO',
  'DU_LIEU_CA_NHAN',
  'KHAC',
] as const
export const REPORT_STATUSES = ['MOI', 'DANG_XU_LY', 'DA_XU_LY', 'BAC_BO'] as const

export type ReportTargetT = (typeof REPORT_TARGETS)[number]
export type ReportReasonT = (typeof REPORT_REASONS)[number]
export type ReportStatusT = (typeof REPORT_STATUSES)[number]

export const DETAIL_MIN = 10
export const DETAIL_MAX = 2000
export const NOTE_MAX = 2000
/** Báo cáo đã đóng bị xoá sau chừng này ngày (ghi ở /privacy). */
export const RETENTION_DAYS = 180
const CLOSED: ReportStatusT[] = ['DA_XU_LY', 'BAC_BO']
const DAY_MS = 86_400_000

// Khoá HMAC cho `ipHash`. Không đặt biến riêng: dùng bí mật danh tính có sẵn; thiếu thì dùng khoá ngẫu nhiên của tiến
// trình (chỉ làm chống trùng quên sau khi khởi động lại - không làm hỏng gì).
const PROCESS_SECRET = randomBytes(32).toString('hex')
const hashSecret = (): string =>
  process.env.REPORT_HASH_SECRET || process.env.INTERNAL_IDENTITY_SECRET || PROCESS_SECRET

/** HMAC của IP, muối theo NGÀY (UTC): cùng người hôm nay và ngày mai cho hai giá trị khác nhau, không đảo ngược được. */
export function hashIp(ip: string, now: Date = new Date()): string {
  const day = now.toISOString().slice(0, 10)
  return createHmac('sha256', hashSecret()).update(`${day}|${ip}`).digest('hex').slice(0, 32)
}

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function newReportCode(): string {
  let s = ''
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return `BC-${s}`
}

const str = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.trim().slice(0, max) : ''

// Bỏ ký tự điều khiển, giữ tab và xuống dòng.
const stripControl = (s: string): string =>
  Array.from(s)
    .filter((ch) => {
      const c = ch.charCodeAt(0)
      return c === 9 || c === 10 || (c >= 32 && c !== 127)
    })
    .join('')

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/

export type ReportInput = {
  targetType: ReportTargetT
  targetSlug: string
  reason: ReportReasonT
  detail: string
  evidenceUrl: string | null
  contactEmail: string | null
}

/** Kiểm + chuẩn hoá thân yêu cầu. Trả lỗi đọc được (tiếng Việt) hoặc dữ liệu sạch. */
export function parseReport(
  body: unknown
): { ok: true; value: ReportInput } | { ok: false; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const targetType = String(b.targetType ?? '') as ReportTargetT
  if (!REPORT_TARGETS.includes(targetType))
    return { ok: false, error: 'Loại nội dung không hợp lệ' }
  const targetSlug = str(b.targetSlug, 200)
  if (!targetSlug) return { ok: false, error: 'Thiếu nội dung cần báo cáo' }
  const reason = String(b.reason ?? '') as ReportReasonT
  if (!REPORT_REASONS.includes(reason)) return { ok: false, error: 'Hãy chọn lý do báo cáo' }
  const detail = stripControl(str(b.detail, DETAIL_MAX + 1))
  if (detail.length < DETAIL_MIN)
    return { ok: false, error: `Mô tả cần ít nhất ${DETAIL_MIN} ký tự` }
  if (detail.length > DETAIL_MAX) return { ok: false, error: `Mô tả tối đa ${DETAIL_MAX} ký tự` }
  if (b.truthful !== true)
    return { ok: false, error: 'Hãy xác nhận thông tin báo cáo là trung thực' }
  let evidenceUrl: string | null = null
  const ev = str(b.evidenceUrl, 501)
  if (ev) {
    try {
      const u = new URL(ev)
      if ((u.protocol !== 'https:' && u.protocol !== 'http:') || ev.length > 500)
        throw new Error('x')
      evidenceUrl = u.toString()
    } catch {
      return {
        ok: false,
        error: 'Liên kết bằng chứng phải là địa chỉ http(s) hợp lệ (tối đa 500 ký tự)',
      }
    }
  }
  let contactEmail: string | null = null
  const em = str(b.contactEmail, 201)
  if (em) {
    if (em.length > 200 || !EMAIL_RE.test(em))
      return { ok: false, error: 'Email liên hệ không hợp lệ' }
    contactEmail = em.toLowerCase()
  }
  return { ok: true, value: { targetType, targetSlug, reason, detail, evidenceUrl, contactEmail } }
}

/** Đích có tồn tại VÀ đang công khai không? Trả tiêu đề chụp lúc gửi, hoặc null. */
export async function resolveTarget(
  type: ReportTargetT,
  slug: string,
  now: Date = new Date()
): Promise<string | null> {
  switch (type) {
    case 'POST': {
      const p = await prisma.post.findFirst({
        where: {
          slug,
          published: true,
          deletedAt: null,
          OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
        },
        select: { title: true },
      })
      return p?.title ?? null
    }
    case 'DOC': {
      const d = await prisma.doc.findFirst({
        where: { slug, deletedAt: null },
        select: { title: true },
      })
      return d?.title ?? null
    }
    case 'PROJECT':
    case 'APP': {
      // Trang `/apps/<mã>` có thật kể cả khi ứng dụng chưa có dự án trong DB.
      const eco = type === 'APP' ? ECO_APP_NAMES.get(slug) : undefined
      if (eco) return eco
      const p = await prisma.project.findFirst({
        where: {
          slug,
          published: true,
          deletedAt: null,
          ...(type === 'APP' ? { kind: 'APP' as const } : {}),
        },
        select: { name: true },
      })
      return p?.name ?? null
    }
    case 'PROFILE': {
      const u = await prisma.user.findFirst({
        where: { username: slug, profilePublic: true },
        select: { username: true, displayName: true },
      })
      return u ? u.displayName || u.username : null
    }
  }
}

/** Xoá báo cáo đã đóng quá hạn lưu giữ (sự kiện xoá theo qua ON DELETE CASCADE). Trả số bản ghi đã xoá. */
export async function purgeClosedReports(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - RETENTION_DAYS * DAY_MS)
  const r = await prisma.contentReport.deleteMany({
    where: { status: { in: CLOSED }, closedAt: { lt: cutoff } },
  })
  return r.count
}

let lastPurge = 0
/** Dọn lười: tối đa một lần mỗi giờ mỗi tiến trình, gắn vào lúc có lưu lượng báo cáo. Lỗi dọn không làm hỏng request. */
function purgeSometimes(): void {
  const now = Date.now()
  if (now - lastPurge < 3_600_000) return
  lastPurge = now
  purgeClosedReports().catch((e) =>
    console.error('[reports] dọn báo cáo quá hạn lỗi:', e instanceof Error ? e.message : e)
  )
}

const wrap =
  (fn: (req: Request, res: Response, next: NextFunction) => unknown): RequestHandler =>
  (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next)

export type ReportsDeps = {
  requireModerator: (req: Request, res: Response) => Promise<User | null>
  internalToken: string
}

export function reportsRouter(deps: ReportsDeps): Router {
  const router = Router()

  /**
   * IP người báo cáo. BFF (Worker) không chuyển IP client trong `x-forwarded-for`; nó đặt `x-tsu-client-ip` từ
   * CF-Connecting-IP. Chỉ TIN header này khi request mang internal token đúng (không thì ai cũng giả được);
   * lưu lượng trực tiếp dùng IP ngang hàng.
   */
  const clientIpOf = (req: Request): string => {
    if (deps.internalToken && internalTokenMatches(req, deps.internalToken)) {
      const h = req.get('x-tsu-client-ip')
      if (h && h.length <= 64 && /^[0-9a-fA-F:.]+$/.test(h)) return h
    }
    return peerIp(req)
  }

  const ipLimit = createRateLimit({
    name: 'reports-ip',
    windowMs: 3_600_000,
    max: Number(process.env.RATE_LIMIT_REPORTS_MAX) || 5,
    keyOf: clientIpOf,
  })

  const PER_TARGET_PER_DAY = Number(process.env.REPORTS_PER_TARGET_DAY) || 20

  router.post(
    '/api/reports',
    ipLimit,
    wrap(async (req, res) => {
      const parsed = parseReport(req.body)
      if (!parsed.ok) return res.status(400).json({ error: parsed.error })
      const input = parsed.value
      const ip = clientIpOf(req)

      // Turnstile ở MÁY CHỦ. Thiếu khoá cấu hình ⇒ 'skipped' (cùng chính sách auth-service); token sai ⇒ chặn.
      const ts = await verifyTurnstile(
        (req.body as Record<string, unknown>)?.turnstileToken,
        ip === 'unknown' ? null : ip
      )
      if (turnstileBlocks(ts))
        return res.status(400).json({ error: 'Xác minh chống bot không đạt - hãy thử lại' })

      const title = await resolveTarget(input.targetType, input.targetSlug)
      if (title === null)
        return res.status(404).json({ error: 'Không tìm thấy nội dung công khai này' })

      const now = new Date()
      const ipHash = hashIp(ip, now)
      const since = new Date(now.getTime() - DAY_MS)

      // Trùng (cùng người + đích + lý do trong 24 giờ) ⇒ 200, không tạo bản ghi mới.
      const dup = await prisma.contentReport.findFirst({
        where: {
          ipHash,
          targetType: input.targetType,
          targetSlug: input.targetSlug,
          reason: input.reason,
          createdAt: { gte: since },
        },
        select: { code: true },
      })
      if (dup) return res.status(200).json({ duplicate: true })

      const onTarget = await prisma.contentReport.count({
        where: {
          targetType: input.targetType,
          targetSlug: input.targetSlug,
          createdAt: { gte: since },
        },
      })
      if (onTarget >= PER_TARGET_PER_DAY) {
        // Đích đã có sẵn nhiều báo cáo trong 24 giờ qua (người kiểm duyệt đã thấy). KHÔNG chặn bằng 429: kẻ xấu
        // lấp ngưỡng sẽ khoá được người khác báo cáo chính nội dung của mình. Nhận như đã gộp, không tạo thêm bản ghi.
        return res.status(200).json({ duplicate: true })
      }

      const reporterId = req.user ? ((await lookupUser(req))?.id ?? null) : null

      let created: { code: string } | null = null
      for (let i = 0; i < 5 && !created; i++) {
        try {
          created = await prisma.contentReport.create({
            data: {
              code: newReportCode(),
              targetType: input.targetType,
              targetSlug: input.targetSlug,
              targetTitle: title.slice(0, 300),
              reason: input.reason,
              detail: input.detail,
              evidenceUrl: input.evidenceUrl,
              contactEmail: input.contactEmail,
              reporterId,
              ipHash,
              events: {
                create: { fromStatus: null, toStatus: 'MOI', note: 'Người đọc gửi báo cáo' },
              },
            },
            select: { code: true },
          })
        } catch (e) {
          // P2002 = trùng mã (hiếm): thử mã khác.
          if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e
        }
      }
      if (!created)
        return res.status(503).json({ error: 'Chưa ghi nhận được báo cáo - hãy thử lại' })
      purgeSometimes()
      return res.status(201).json({ code: created.code })
    })
  )

  const card = (r: Prisma.ContentReportGetPayload<object>) => ({
    id: r.id,
    code: r.code,
    targetType: r.targetType,
    targetSlug: r.targetSlug,
    targetTitle: r.targetTitle,
    reason: r.reason,
    status: r.status,
    detail: r.detail,
    evidenceUrl: r.evidenceUrl,
    contactEmail: r.contactEmail,
    reporterId: r.reporterId,
    resolution: r.resolution,
    handledById: r.handledById,
    closedAt: r.closedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  })

  router.get(
    '/api/admin/reports',
    wrap(async (req, res) => {
      if (!(await deps.requireModerator(req, res))) return
      purgeSometimes()
      const q = req.query
      const where: Prisma.ContentReportWhereInput = {}
      const status = String(q.status ?? '')
      if (REPORT_STATUSES.includes(status as ReportStatusT)) where.status = status as ReportStatusT
      const reason = String(q.reason ?? '')
      if (REPORT_REASONS.includes(reason as ReportReasonT)) where.reason = reason as ReportReasonT
      const targetType = String(q.targetType ?? '')
      if (REPORT_TARGETS.includes(targetType as ReportTargetT))
        where.targetType = targetType as ReportTargetT
      const text = str(q.q, 100)
      if (text) {
        where.OR = [
          { code: { contains: text, mode: 'insensitive' } },
          { targetSlug: { contains: text, mode: 'insensitive' } },
          { targetTitle: { contains: text, mode: 'insensitive' } },
          { detail: { contains: text, mode: 'insensitive' } },
        ]
      }
      const paging = parsePaging(q)
      const [total, rows, grouped] = await Promise.all([
        prisma.contentReport.count({ where }),
        prisma.contentReport.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: paging.skip,
          take: paging.take,
        }),
        prisma.contentReport.groupBy({ by: ['status'], _count: { _all: true } }),
      ])
      const counts: Record<string, number> = { MOI: 0, DANG_XU_LY: 0, DA_XU_LY: 0, BAC_BO: 0 }
      for (const g of grouped) counts[g.status] = g._count._all
      res.json({ data: rows.map(card), meta: pageMeta(total, paging), counts })
    })
  )

  router.get(
    '/api/admin/reports/:id',
    wrap(async (req, res) => {
      if (!(await deps.requireModerator(req, res))) return
      const r = await prisma.contentReport.findUnique({
        where: { id: String(req.params.id) },
        include: { events: { orderBy: { createdAt: 'asc' } } },
      })
      if (!r) return res.status(404).json({ error: 'Không tìm thấy báo cáo' })
      res.json({ ...card(r), events: r.events })
    })
  )

  router.patch(
    '/api/admin/reports/:id',
    wrap(async (req, res) => {
      const me = await deps.requireModerator(req, res)
      if (!me) return
      const to = String(req.body?.status ?? '') as ReportStatusT
      if (!REPORT_STATUSES.includes(to))
        return res.status(400).json({ error: 'Trạng thái không hợp lệ' })
      const note = stripControl(str(req.body?.note, NOTE_MAX + 1))
      if (note.length > NOTE_MAX)
        return res.status(400).json({ error: `Ghi chú tối đa ${NOTE_MAX} ký tự` })
      if (CLOSED.includes(to) && note.length < 3) {
        return res
          .status(400)
          .json({ error: 'Cần ghi chú khi đóng báo cáo (đã xử lý hoặc bác bỏ)' })
      }
      const cur = await prisma.contentReport.findUnique({ where: { id: String(req.params.id) } })
      if (!cur) return res.status(404).json({ error: 'Không tìm thấy báo cáo' })
      if (cur.status === to) return res.status(409).json({ error: 'Báo cáo đã ở trạng thái này' })
      const now = new Date()
      const [updated] = await prisma.$transaction([
        prisma.contentReport.update({
          where: { id: cur.id },
          data: {
            status: to,
            handledById: me.id,
            closedAt: CLOSED.includes(to) ? now : null,
            resolution: CLOSED.includes(to) ? note : cur.resolution,
          },
        }),
        prisma.contentReportEvent.create({
          data: {
            reportId: cur.id,
            fromStatus: cur.status,
            toStatus: to,
            actorId: me.id,
            actorName: me.displayName || me.username,
            note: note || null,
          },
        }),
      ])
      res.json(card(updated))
    })
  )

  return router
}
