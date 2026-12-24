require('source-map-support').install()
require('dotenv').config({ quiet: true })
// npm workspace đặt cwd ở thư mục service, nơi không có .env - nạp thêm .env ở
// gốc repo. Thiếu bước này thì `npm --workspace ... test` chạy không có
// DATABASE_URL và mọi route chạm DB đều trả 500.
if (!process.env.DATABASE_URL) {
  require('dotenv').config({ quiet: true, path: require('path').join(__dirname, '../../../.env') })
}
import express from 'express'
import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express'
import { prisma } from '@tsumind/db'
import {
  requireConsole,
  createAuthMiddleware,
  edgeGuard,
  edgeStats,
  internalTokenMatches,
  lookupUser,
  requireSecondFactor,
  requireStepUp,
  tokenMatchesAny,
  contributedRepos,
  ECO_CONTRIBUTOR_GITHUB_IDS,
} from '@tsumind/auth'
import { reportsRouter } from './reports'
import { createRateLimit, identityKey, largePageRateLimit, peerIp } from '@tsumind/ratelimit'
import type { Prisma, Project, ProjectRelease, User } from '@prisma/client'
import { hasAtLeastRole, pageMeta, parsePaging } from '@tsumind/types'
import * as releaseSigning from './releaseSigning'
import * as versions from './versionsManifest'
import * as versionsPre from './versionsPre'
import * as raiseAuth from './versionsRaiseAuth'
import * as anNinh from './releaseSecurity'
import { createSlugIndex } from './slugIndex'
import {
  store as objectStore,
  MAX_RELEASE_BYTES,
  RELEASE_FILE_TYPES,
  loaiTepPhatHanh,
  tenTepTrongKho,
} from './objectStore'
import { randomBytes } from 'crypto'

type Notifier = { alert: (payload: Record<string, unknown>) => Promise<void> }

/**
 * Đọc một tham số truy vấn dạng CHUỖI.
 *
 * Express khai `req.query.x` là `string | ParsedQs | (string|ParsedQs)[] |
 * undefined` - và nó nói đúng: người gọi điều khiển hình dạng này. `?limit=1`
 * cho chuỗi, `?limit=1&limit=2` cho mảng, `?limit[a]=1` cho object. Bản cũ đưa
 * thẳng giá trị đó vào parseInt, nơi mảng bị ép về chuỗi và object thành NaN -
 * im lặng cả hai trường hợp. Ở đây chỉ chuỗi mới được đi tiếp.
 */
const qStr = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)
const qInt = (v: unknown, dflt: number): number => {
  const n = parseInt(qStr(v) ?? '', 10)
  return Number.isFinite(n) && n > 0 ? n : dflt
}

let notify: Notifier = { alert: async () => {} }
try {
  notify = require('../../../packages/observability/notify')
} catch (e) {
  /* observability không bắt buộc */
}
const app = express()
// CP1: khoá origin `X-Tsu-Edge` - ĐẦU TIÊN, trước mọi thứ (xem @tsumind/auth edge.ts).
app.use(edgeGuard())
app.use(express.json({ limit: '1mb' }))

// Header bảo mật cho mọi phản hồi của service. Ba service đều phục vụ cho bên
// thứ ba (huy hiệu SVG, JWKS, trang xác minh), nên `nosniff` ở đây không thừa:
// nó chặn trình duyệt tự diễn giải một phản hồi thành HTML thực thi được.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  next()
})

// Chỉ mục slug (hạn mức Neon, src/slugIndex.ts): slug dự án lạ ⇒ 404 không chạm DB.
// Mọi request ghi xoá chỉ mục lúc BẮT ĐẦU và lúc XONG (bộ đếm thế hệ trong module loại lượt nạp chồng lên).
// `SLUG_INDEX=off` tắt hẳn (test tích hợp tạo hàng thẳng bằng prisma, ngoài đường ghi của service).
const slugIndex = createSlugIndex(
  async () => {
    const rows = await prisma.project.findMany({
      where: { deletedAt: null },
      select: { slug: true },
    })
    return new Set(rows.map((r) => r.slug))
  },
  { onError: (err) => console.error('[slugIndex] nạp lỗi - hỏi DB như cũ:', err) }
)
const slugMayExist = (slug: string | undefined): Promise<boolean> =>
  process.env.SLUG_INDEX === 'off' || !slug ? Promise.resolve(true) : slugIndex.mayExist(slug)
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    slugIndex.invalidate()
    const done = () => slugIndex.invalidate()
    res.once('finish', done)
    res.once('close', done)
  }
  next()
})

const port = process.env.PORT || process.env.PORT_CONTENT_SERVICE || 4001
// Mặc định 0.0.0.0 - đừng đổi: bind loopback bên trong container là tự cắt liên
// lạc giữa các container. Máy dev đặt BIND_HOST=127.0.0.1 qua .env (topology).
const bindHost = process.env.BIND_HOST || '0.0.0.0'

// Xác thực dùng chung. Trước đây mỗi service giữ một bản authMiddleware gần
// trùng nhau, và CLAUDE.md phải cảnh báo "đổi hành vi xác thực phải sửa cả ba".
const auth = createAuthMiddleware('content')

// Bọc handler async: Promise bị từ chối mà không có .catch sẽ không bao giờ tới
// được error handler của Express - request treo cho tới khi client bỏ cuộc.
//
// `req` mang tham số đường dẫn kiểu `string`: @types/express 5 khai
// `string | string[]` vì path-to-regexp 8 cho phép wildcard `*name` (trả mảng).
// Service này KHÔNG có route wildcard nào - mọi tham số là `:name` nên luôn là
// chuỗi. Thêm route `*name` thì đừng đi qua asyncHandler này.
type FlatParamsRequest = Request<Record<string, string>>
const asyncHandler =
  (fn: (req: FlatParamsRequest, res: Response, next: NextFunction) => unknown): RequestHandler =>
  (req, res, next) =>
    Promise.resolve(fn(req as FlatParamsRequest, res, next)).catch(next)

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'content-service' }))

// Khoá công khai ký bản phát hành. CÔNG KHAI có chủ đích và nằm NGOÀI /api, nên
// không dính cổng INTERNAL_API_TOKEN bên dưới: người tải tự xác minh chữ ký
// offline mà không phải tin API của tsudev. Frontend rewrite
// /.well-known/tsudev-release-jwks.json về đây (qua /api/releases/jwks).
app.get('/.well-known/tsudev-release-jwks.json', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600')
  res.json(releaseSigning.jwks())
})

// INT1-a: bản kê phiên bản có chữ ký (APP_INTEGRITY 2.1) - công khai, ngoài /api như JWKS.
// Trả CHUỖI đã ký nguyên văn (res.send, không res.json): chữ ký phủ đúng từng byte.
const sendVersions =
  (part: 'body' | 'sig'): RequestHandler =>
  async (_req, res, next) => {
    try {
      const m = await versions.current()
      if (!m) return res.status(503).json({ error: 'versions_unavailable' })
      res.setHeader('Cache-Control', 'public, max-age=300')
      res.type(part === 'body' ? 'application/json' : 'text/plain')
      return res.send(part === 'body' ? m.body : m.sig)
    } catch (e) {
      return next(e)
    }
  }
app.get('/.well-known/tsudev/versions.json', sendVersions('body'))
app.get('/.well-known/tsudev/versions.json.sig', sendVersions('sig'))
app.get('/.well-known/tsudev/versions-jwks.json', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600')
  res.json(versions.jwks())
})

// Ba service backend nằm trên URL Render CÔNG KHAI - không giấu sau mạng nội bộ
// được, vì frontend-main chạy trên Cloudflare Workers, ngoài mạng Render. Cổng
// chặn này là lớp bù: chỉ ai biết INTERNAL_API_TOKEN mới gọi được /api.
//
// TỰ NGUYỆN: biến không đặt thì middleware là no-op, nên local dev và CI không
// đổi hành vi. Đặt nó ở Render (và cùng giá trị cho biến của frontend) là bật.
// /health đứng ngoài để health check của Render vẫn chạy.
const INTERNAL_TOKEN = process.env.INTERNAL_API_TOKEN || ''

// Giới hạn tần suất cho lưu lượng TRỰC TIẾP (không mang internal token tin cậy).
// Lưu lượng qua BFF của Next mang token đúng được MIỄN TRỪ: BFF không chuyển IP
// client xuống, nên giới hạn theo IP mà không miễn trừ sẽ gộp cả site vào một xô
// (xem @tsumind/ratelimit). Đặt TRƯỚC cổng token để chặn dội request không hợp lệ
// rẻ tiền. Ngưỡng chỉnh được qua env cho vận hành và test.
const directLimit = createRateLimit({
  name: 'content-direct',
  // IP NGANG HÀNG (phần tử cuối XFF): phần tử đầu do người gửi tự đặt được.
  keyOf: peerIp,
  windowMs: 60_000,
  max: Number(process.env.RATE_LIMIT_DIRECT_MAX) || 300,
})
app.use('/api', (req, res, next) => {
  if (internalTokenMatches(req, INTERNAL_TOKEN)) return next()
  return directLimit(req, res, next)
})

app.use('/api', (req, res, next) => {
  if (!INTERNAL_TOKEN) return next()
  if (internalTokenMatches(req, INTERNAL_TOKEN)) return next()
  return res.status(401).json({ error: 'Thiếu hoặc sai x-internal-token' })
})

// Giới hạn THEO TÀI KHOẢN cho lưu lượng đã xác thực đi qua BFF. `directLimit` ở
// trên miễn trừ BFF (mọi người dùng chung IP egress của Worker), nên trước đây
// một tài khoản đã đăng nhập gọi được các đường ghi KHÔNG giới hạn. Khoá là `sub`
// của khẳng định danh tính (identityKey); chỉ đếm request CÓ danh tính - SSR ẩn
// danh của các trang công khai không bị gộp vào một xô.
const accountLimit = createRateLimit({
  name: 'content-account',
  windowMs: 60_000,
  max: Number(process.env.RATE_LIMIT_ACCOUNT_MAX) || 600,
  keyOf: identityKey,
  when: (req) => typeof req.headers.authorization === 'string',
})
app.use('/api', accountLimit)

// XÁC THỰC TUỲ CHỌN, không phải chặn cứng. Gắn req.user nếu người gọi có mang
// danh tính; KHÔNG từ chối nếu không có.
//
// Trước đây đây là `app.use('/api', auth)` - chặn cứng - và nó làm production
// trống trơn: blog, tài liệu và dự án là nội dung CÔNG KHAI, nhưng BFF của Next
// gọi SSR chỉ kèm x-internal-token chứ không có Bearer JWT (không có phiên người
// dùng nào khi khách vãng lai mở trang). Ở local khi ấy không lộ ra vì
// AUTH_DEV_BYPASS bật; ở production nó trả 401, `lib/api.ts` nuốt lỗi thành []
// nên TRIỆU CHỨNG LÀ TRANG TRỐNG, KHÔNG PHẢI TRANG LỖI.
//
// An toàn vì đường ghi không dựa vào lớp này: mọi route ghi nằm dưới /api/admin
// và tự gọi requireAdmin(), vốn đọc vai trò TỪ DB và trả 401 khi thiếu req.user
// - fail closed.
//
// Token SAI vẫn bị từ chối: chỉ bỏ qua khi người gọi không đưa gì cả.
//
// Nhánh AUTH_DEV_BYPASS đã bị gỡ cùng với chính cờ đó. Nó làm mọi request ở
// local đi qua xác thực bắt buộc trong khi ở production thì không - tức là hai
// môi trường chạy hai đường khác nhau ngay tại chỗ nhạy cảm nhất, và đó là lý
// do lỗi 401 của production không bao giờ lộ ra khi chạy local.
const optionalAuth: RequestHandler = (req, res, next) => {
  const bearer = /^Bearer /i.test(req.get('authorization') || '')
  if (!bearer) return next()
  return auth(req, res, next)
}
app.use('/api', optionalAuth)

// CỔNG VÙNG ĐIỀU HÀNH (CP3, ADR-0005 L5): đường ghi quản trị chỉ nhận khẳng định danh tính do Worker
// `console.` ký - Worker công khai bị chiếm không đăng, duyệt hay phát hành được gì. Gắn theo TIỀN TỐ để route mới
// tự nằm sau cổng; cổng quyền (vai trò từ DB + 2FA) vẫn nằm trong từng route.
// Giới hạn tần suất cho bề mặt điều hành (CP3), đặt TRƯỚC cổng xác thực/vùng: đếm theo tài khoản (`sub` của khẳng
// định), không có thì theo IP. Ngưỡng rộng cho người điều hành thật, đủ chặn dội request.
const consoleRateLimit = createRateLimit({
  name: 'content-console',
  windowMs: 60_000,
  max: Number(process.env.RATE_LIMIT_CONSOLE_MAX) || 300,
  keyOf: identityKey,
})
app.use(['/api/admin'], consoleRateLimit, requireConsole('content-service'))

// ---------------- Dự án & bản quyền ----------------
//
// Đọc: công khai. Ghi: chỉ ADMIN, kiểm bằng vai trò LƯU TRONG DB qua
// requireAdmin(). Thêm đường ghi mới phải theo đúng khuôn đó.

const PROJECT_KINDS = new Set(['APP', 'TOOL', 'LIBRARY', 'SERVICE'])
const RELEASE_CHANNELS = new Set(['STABLE', 'BETA', 'ALPHA'])
const RELEASE_PLATFORMS = new Set(['ANDROID', 'WINDOWS', 'MACOS', 'LINUX', 'WEB', 'SOURCE'])

const PROJECT_STATUSES = new Set(['WIP', 'BETA', 'STABLE', 'ARCHIVED'])
const COPYRIGHT_STATUSES = new Set(['NONE', 'PENDING', 'REGISTERED'])

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

async function requireAdmin(req: Request, res: Response): Promise<User | null> {
  // lookupUser() của @tsumind/auth: tra cứu chứ KHÔNG tạo (đường ghi phải khớp
  // một User có thật), và nó cũng đối chiếu sessionVersion để một phiên đã bị
  // thu hồi không đi qua được. Trước đây đây là bản `actingUser` cục bộ - bản
  // thứ ba của cùng một hàm, và là bản duy nhất bỏ sót phép so sánh đó.
  const user = await lookupUser(req)
  if (!user) {
    res.status(401).json({ error: 'Bạn cần đăng nhập' })
    return null
  }
  if (!hasAtLeastRole(user.role, 'ADMIN')) {
    res.status(403).json({ error: 'Yêu cầu quyền quản trị' })
    return null
  }
  // Ép 2FA (G6): ADMIN chưa có TOTP đã xác nhận ⇒ 403
  // MFA_REQUIRED (passkey KHÔNG tính - xem hasConfirmedTotp); lỗi DB ⇒ 503. Kiểm ở @tsumind/auth, dùng chung với requireOwner.
  if (!(await requireSecondFactor(user, res))) return null
  return user
}

/**
 * P2.2: như requireAdmin nhưng ngưỡng MODERATOR - xem và xử lý báo cáo nội dung.
 * Cùng cổng 2FA: báo cáo chứa lời người gửi, không để lộ khi tài khoản bị chiếm.
 */
async function requireModerator(req: Request, res: Response): Promise<User | null> {
  const user = await lookupUser(req)
  if (!user) {
    res.status(401).json({ error: 'Bạn cần đăng nhập' })
    return null
  }
  if (!hasAtLeastRole(user.role, 'MODERATOR')) {
    res.status(403).json({ error: 'Yêu cầu quyền kiểm duyệt' })
    return null
  }
  if (!(await requireSecondFactor(user, res))) return null
  return user
}

/** Người thao tác, dạng mà nhật ký `TrustAuditLog` lưu. */
const tacNhanCua = (u: Pick<User, 'id' | 'username' | 'displayName'>): anNinh.TacNhan => ({
  id: u.id,
  name: u.displayName || u.username,
})

const projectCard = (p: Project) => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  summary: p.summary,
  kind: p.kind,
  status: p.status,
  version: p.version,
  releasedAt: p.releasedAt,
  license: p.license,
  copyrightStatus: p.copyrightStatus,
  copyrightNo: p.copyrightNo,
  copyrightAt: p.copyrightAt,
  repoUrl: p.repoUrl,
  homepageUrl: p.homepageUrl,
  featured: p.featured,
})

/// Nhận và làm sạch phần thân request. Trả { data } hoặc { error }.
type ProjectWritable = Partial<Prisma.ProjectUncheckedCreateInput>
/**
 * Discriminant tường minh (`ok`) chứ không phải "có trường error hay không".
 * Nhờ nó mà sau `if (!parsed.ok) return`, TypeScript BIẾT `parsed.data` có mặt -
 * không còn chỗ nào đọc data của một request đã bị từ chối.
 */
type ReadBodyResult = { ok: true; data: ProjectWritable } | { ok: false; error: string }

function readProjectBody(body: unknown, { partial }: { partial: boolean }): ReadBodyResult {
  const b = (body ?? {}) as Record<string, unknown>
  const data: ProjectWritable = {}
  // Các vòng lặp bên dưới gán theo khoá động. Giữ MỘT tham chiếu lỏng kiểu ở đây
  // thay vì rắc cast khắp nơi - hình dạng trả về cho nơi gọi vẫn là ProjectWritable.
  const loose = data as Record<string, unknown>
  const set = (key: string, value: unknown) => {
    if (value !== undefined) loose[key] = value
  }

  if (!partial || b.slug !== undefined) {
    const slug = (b.slug || '').toString().trim().toLowerCase()
    if (!SLUG_RE.test(slug))
      return { ok: false, error: 'slug phải là chữ thường, số và dấu gạch nối (ví dụ: tsudev-cli)' }
    data.slug = slug
  }
  if (!partial || b.name !== undefined) {
    const name = (b.name || '').toString().trim()
    if (!name) return { ok: false, error: 'Thiếu name' }
    data.name = name
  }
  if (!partial || b.summary !== undefined) {
    const summary = (b.summary || '').toString().trim()
    if (!summary) return { ok: false, error: 'Thiếu summary' }
    data.summary = summary
  }

  // Ba trường enum: Set.has() nhận `unknown` nên bản cũ vẫn "kiểm" đúng lúc chạy,
  // nhưng giá trị đi ra vẫn là `any`. Thu hẹp về string trước khi tra Set thì
  // vừa giữ nguyên hành vi, vừa không để `any` chảy vào tầng Prisma.
  if (b.kind !== undefined) {
    const kind = String(b.kind)
    if (!PROJECT_KINDS.has(kind)) return { ok: false, error: `kind không hợp lệ: ${kind}` }
    data.kind = kind as Prisma.ProjectUncheckedCreateInput['kind']
  }
  if (b.status !== undefined) {
    const status = String(b.status)
    if (!PROJECT_STATUSES.has(status)) return { ok: false, error: `status không hợp lệ: ${status}` }
    data.status = status as Prisma.ProjectUncheckedCreateInput['status']
  }
  if (b.copyrightStatus !== undefined) {
    const cs = String(b.copyrightStatus)
    if (!COPYRIGHT_STATUSES.has(cs))
      return { ok: false, error: `copyrightStatus không hợp lệ: ${cs}` }
    data.copyrightStatus = cs as Prisma.ProjectUncheckedCreateInput['copyrightStatus']
  }

  // REGISTERED mà không có số giấy chứng nhận là một khẳng định pháp lý không có
  // gì chống lưng - chặn ngay ở đây, đừng để nó hiện lên trang công khai.
  const nextCopyright = data.copyrightStatus
  const nextNo = b.copyrightNo === undefined ? undefined : String(b.copyrightNo || '').trim()
  if (nextCopyright === 'REGISTERED' && !partial && !nextNo)
    return { ok: false, error: 'copyrightStatus=REGISTERED thì bắt buộc có copyrightNo' }
  for (const k of [
    'descriptionMd',
    'version',
    'repoUrl',
    'homepageUrl',
    'downloadUrl',
    'license',
  ]) {
    if (b[k] !== undefined) loose[k] = b[k] === null ? null : String(b[k])
  }
  for (const k of ['copyrightNo', 'copyrightOwner']) {
    if (b[k] !== undefined) loose[k] = b[k] === null || b[k] === '' ? null : String(b[k])
  }
  for (const k of ['releasedAt', 'copyrightAt']) {
    const v = b[k]
    if (v === undefined) continue
    if (v === null || v === '') {
      set(k, null)
      continue
    }
    // `new Date(x)` nhận cả number lẫn string; mọi thứ khác cho Invalid Date và
    // bị bỏ qua ở dòng dưới, đúng như bản cũ.
    const d = new Date(v as string | number)
    if (Number.isNaN(d.getTime())) continue
    loose[k] = d
  }
  for (const k of ['featured', 'published']) {
    if (b[k] !== undefined) loose[k] = Boolean(b[k])
  }
  if (b.sortOrder !== undefined) data.sortOrder = parseInt(String(b.sortOrder), 10) || 0

  return { ok: true, data }
}

app.get(
  '/api/projects',
  asyncHandler(async (req, res) => {
    // `deletedAt: null` bắt buộc trên mọi đường đọc công khai - xem đợt 5 của
    // docs/refactor-newsroom-agents.md.
    const where: Prisma.ProjectWhereInput = { published: true, deletedAt: null }
    const kind = qStr(req.query.kind)
    const status = qStr(req.query.status)
    const copyright = qStr(req.query.copyright)
    if (kind && PROJECT_KINDS.has(kind)) where.kind = kind as Prisma.ProjectWhereInput['kind']
    if (status && PROJECT_STATUSES.has(status))
      where.status = status as Prisma.ProjectWhereInput['status']
    if (copyright && COPYRIGHT_STATUSES.has(copyright))
      where.copyrightStatus = copyright as Prisma.ProjectWhereInput['copyrightStatus']
    if (req.query.featured === '1') where.featured = true

    const take = Math.min(qInt(req.query.limit, 50), 100)
    const projects = await prisma.project.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take,
    })
    res.json(projects.map(projectCard))
  })
)

// Phase TEAM: hồ sơ công khai (opt-in). CHỈ trả trường công khai; tắt/không đủ điều kiện/tài khoản
// ngưng hoạt động ⇒ 404 (không lộ sự tồn tại tài khoản). Không bao giờ trả email, role, id.
const publicProfileWhere: Prisma.UserWhereInput = {
  profilePublic: true,
  deactivatedAt: null,
  deletionScheduledAt: null,
  suspendedAt: null,
  // ADR-0008 mục 4 (cùng điều kiện `profileEligible` của @tsumind/auth mà đường ghi ở auth-service dùng): AUTHOR+
  // HOẶC liên kết GitHub đã xác minh qua OAuth có ID SỐ trong danh sách người đóng góp repo PUBLIC của hệ.
  // "Có GitHub liên kết" thôi KHÔNG đủ (đăng ký bằng GitHub đang mở); đối chiếu ID, không đối chiếu login.
  // Hồ sơ đã bật mà người đó rời danh sách (vd. repo chuyển private) ⇒ tự 404 ở đây, không cần dọn dữ liệu.
  OR: [
    { role: { in: ['AUTHOR', 'MODERATOR', 'ADMIN', 'OWNER'] } },
    {
      oauthAccounts: {
        some: { provider: 'github', providerAccountId: { in: [...ECO_CONTRIBUTOR_GITHUB_IDS] } },
      },
    },
  ],
}
const publicProfileSelect = {
  username: true,
  displayName: true,
  bio: true,
  avatarUrl: true,
  profileWebsite: true,
  createdAt: true,
  oauthAccounts: {
    where: { provider: 'github' },
    select: { handle: true, providerAccountId: true },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.UserSelect
const toPublicProfile = (u: {
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  profileWebsite: string | null
  oauthAccounts: { handle: string | null; providerAccountId: string }[]
}) => ({
  username: u.username,
  displayName: u.displayName || u.username,
  bio: u.bio,
  avatarUrl: u.avatarUrl,
  website: u.profileWebsite,
  ...githubOf(u.oauthAccounts),
})

/**
 * handle GitHub hiển thị + repo đã đóng góp lấy từ CÙNG MỘT liên kết (rà độc lập Phase TEAM 13/12: tài khoản có thể có hai liên
 * kết GitHub - handle của liên kết này đi kèm repo của liên kết kia là nói sai). Ưu tiên liên kết là người đóng góp,
 * không có thì liên kết cũ nhất. KHÔNG trả providerAccountId ra ngoài.
 */
function githubOf(accounts: { handle: string | null; providerAccountId: string }[]) {
  const withRepos = accounts.map((a) => ({ a, repos: contributedRepos(a.providerAccountId) }))
  const pick = withRepos.find((x) => x.repos.length > 0) ?? withRepos[0]
  return { github: pick?.a.handle ?? null, repos: [...(pick?.repos ?? [])].sort() }
}

app.get(
  '/api/people',
  asyncHandler(async (req, res) => {
    const take = Math.min(qInt(req.query.limit, 60), 100)
    const rows = await prisma.user.findMany({
      where: publicProfileWhere,
      select: publicProfileSelect,
      orderBy: [{ createdAt: 'asc' }],
      take,
    })
    res.json(rows.map(toPublicProfile))
  })
)

app.get(
  '/api/people/:username',
  asyncHandler(async (req, res) => {
    const row = await prisma.user.findFirst({
      where: { ...publicProfileWhere, username: req.params.username },
      select: publicProfileSelect,
    })
    if (!row) return res.status(404).json({ error: 'Không tìm thấy hồ sơ', code: 'NOT_FOUND' })
    res.json(toPublicProfile(row))
  })
)

app.get(
  '/api/projects/:slug',
  asyncHandler(async (req, res) => {
    if (!(await slugMayExist(req.params.slug)))
      return res.status(404).json({ error: 'Không tìm thấy dự án', code: 'NOT_FOUND' })
    const project = await prisma.project.findUnique({ where: { slug: req.params.slug } })
    // `code` là HỢP ĐỒNG với BFF (apps/frontend-main/lib/api.ts): 404 có mã ⇒ trang ISR trả `notFound`; 404 KHÔNG mã
    // ⇒ BFF coi là lỗi và ISR giữ bản 200 cũ, dự án đã gỡ hiện công khai mãi (rà độc lập PR #530).
    if (!project || project.deletedAt || !project.published)
      return res.status(404).json({ error: 'Không tìm thấy dự án', code: 'NOT_FOUND' })
    res.json(project)
  })
)

/// Thẻ phát hành công khai.
///
/// `storageKey` KHÔNG BAO GIỜ ra ngoài. Nó là khoá nội bộ trong R2, và để nó rò
/// ra là mời người ta thử gọi thẳng bucket - trong khi lượt tải PHẢI đi qua
/// route đếm ở dưới. Đường tải đối ngoại duy nhất là `downloadPath`.
const releaseCard = (r: ProjectRelease, slug: string) => ({
  id: r.id,
  version: r.version,
  channel: r.channel,
  platform: r.platform,
  // Chuỗi rỗng trong database nghĩa là "không phân biệt kiến trúc"; đối ngoại
  // nó là `null`. Lưu rỗng thay vì NULL là bắt buộc để ràng buộc UNIQUE có tác
  // dụng (SQL coi NULL != NULL) - xem chú thích ở schema.prisma.
  arch: r.arch || null,
  fileName: r.fileName,
  fileSize: r.fileSize,
  sha256: r.sha256,
  signature: r.signature,
  signingKid: r.signingKid,
  releaseNotesMd: r.releaseNotesMd,
  minOsVersion: r.minOsVersion,
  downloadCount: r.downloadCount,
  publishedAt: r.publishedAt,
  /// Nền tảng WEB/SOURCE trỏ ra ngoài (địa chỉ app, repo); mọi nền tảng khác đi
  /// qua route đếm của chính site. Quyết định điều hướng nằm ở ĐÂY chứ không ở
  /// giao diện: nếu để client tự chọn thì một ngày nào đó nó sẽ gọi thẳng R2 và
  /// bộ đếm lặng lẽ đứng yên.
  externalUrl: r.externalUrl,
  downloadPath: r.storageKey ? `/api/projects/${slug}/releases/${r.id}/download` : null,
})

/// Danh sách bản phát hành của một dự án - CÔNG KHAI.
///
/// Mặc định chỉ trả kênh STABLE. Beta/alpha phải xin bằng `?channel=`, vì trang
/// tải về của một người dùng bình thường không được phép mời họ tải bản alpha.
app.get(
  '/api/projects/:slug/releases',
  asyncHandler(async (req, res) => {
    // Buộc thành `string`: express khai `req.params` lỏng nên dưới `strict` nó
    // là `string | undefined`, dù route đã khớp `/:slug` thì nó không thể thiếu.
    const slug = String(req.params.slug || '')
    const project = await prisma.project.findUnique({
      where: { slug },
      select: { id: true, published: true, deletedAt: true },
    })
    if (!project || !project.published || project.deletedAt)
      return res.status(404).json({ error: 'Không tìm thấy dự án' })

    const channel = qStr(req.query.channel)
    const where: Prisma.ProjectReleaseWhereInput = {
      projectId: project.id,
      // Bản nháp (`publishedAt: null`), đã thu hồi, hay đang có sự cố an ninh
      // (lệch toàn vẹn, nghi mã độc) KHÔNG lọt ra trang công khai. Một điều kiện
      // dùng chung cho mọi đường đọc công khai: releaseSecurity.ts `CONG_KHAI`.
      ...anNinh.CONG_KHAI,
    }
    if (channel && RELEASE_CHANNELS.has(channel))
      where.channel = channel as Prisma.ProjectReleaseWhereInput['channel']
    else where.channel = 'STABLE'

    const releases = await prisma.projectRelease.findMany({
      where,
      orderBy: [{ publishedAt: 'desc' }],
      take: Math.min(qInt(req.query.limit, 50), 100),
    })
    res.json(releases.map((r) => releaseCard(r, slug)))
  })
)

/// MỌI bản phát hành đang công bố, gộp theo dự án - CÔNG KHAI.
///
/// Vì sao có endpoint này thay vì để trang chủ gọi `/releases` cho từng dự án:
/// khối "Tải app" ở trang chủ cần biết dự án NÀO có tệp tải về, và câu đó không
/// trả lời được bằng danh sách dự án - phải đọc bảng phát hành. Gọi lần lượt thì
/// thành N+1 lượt mạng ở mỗi lần dựng trang chủ, trên một backend ngủ sau 15
/// phút và một database tính tiền theo thời gian thức.
///
/// Trả về MẢNG đã gộp chứ không phải map: thứ tự dự án là thông tin (nó theo
/// `sortOrder` do chủ dự án đặt), và JSON object không bảo toàn thứ tự một cách
/// đáng tin.
app.get(
  '/api/releases',
  asyncHandler(async (req, res) => {
    const channel = qStr(req.query.channel)
    const kenh = channel && RELEASE_CHANNELS.has(channel) ? channel : 'STABLE'

    const projects = await prisma.project.findMany({
      where: {
        published: true,
        deletedAt: null,
        releases: {
          some: {
            ...anNinh.CONG_KHAI,
            channel: kenh as Prisma.ProjectReleaseWhereInput['channel'],
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: Math.min(qInt(req.query.limit, 20), 50),
      include: {
        releases: {
          where: {
            ...anNinh.CONG_KHAI,
            channel: kenh as Prisma.ProjectReleaseWhereInput['channel'],
          },
          orderBy: [{ publishedAt: 'desc' }],
        },
      },
    })

    res.json(
      projects.map((p) => ({
        project: projectCard(p),
        releases: p.releases.map((r) => releaseCard(r, p.slug)),
      }))
    )
  })
)

/// Đếm lượt tải rồi chuyển hướng tới tệp.
///
/// Vì sao phải có một chặng ở giữa thay vì đưa URL R2 ra thẳng giao diện: bộ đếm
/// sống ở đây. Một đường tải đi thẳng vào bucket thì `downloadCount` đứng yên
/// mãi mãi và không ai phát hiện, vì con số 0 trông giống hệt "chưa ai tải".
///
/// `increment` chạy TRƯỚC khi chuyển hướng và KHÔNG được await lồng trong nhánh
/// lỗi: đếm hụt một lượt là chấp nhận được, nhưng từ chối một lượt tải vì bộ đếm
/// lỗi thì không.
app.get(
  '/api/projects/:slug/releases/:id/download',
  asyncHandler(async (req, res) => {
    const release = await prisma.projectRelease.findFirst({
      where: {
        id: req.params.id,
        // Thu hồi / lệch toàn vẹn / nghi mã độc ⇒ link tải chết ngay (404), kể cả
        // link đã được chia sẻ ra ngoài trước đó.
        ...anNinh.CONG_KHAI,
        project: { slug: req.params.slug, published: true, deletedAt: null },
      },
      select: { id: true, storageKey: true, externalUrl: true, fileName: true },
    })
    if (!release) return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })

    // Tệp trong R2 đi qua URL PRESIGN thời hạn ngắn, không phải `endpoint/bucket/key`
    // trần: bucket production không mở đọc ẩn danh - xem objectStore.ts.
    const dich = release.storageKey
      ? await objectStore.presignGet(release.storageKey, release.fileName)
      : release.externalUrl
    if (!dich)
      return res
        .status(409)
        .json({ error: 'Bản phát hành này chưa có tệp hoặc đường dẫn - dữ liệu không đầy đủ' })

    try {
      await prisma.projectRelease.update({
        where: { id: release.id },
        data: { downloadCount: { increment: 1 } },
      })
    } catch (e) {
      // Đếm hụt thì chỉ mất một con số; chặn lượt tải thì mất người dùng.
      console.error('[content] không tăng được downloadCount:', e)
    }

    // 302 chứ không 301: đích có thể đổi (xoay bucket, đổi tên miền R2), và 301
    // bị trình duyệt cache vĩnh viễn nên một lần sai là sai mãi trên máy đó.
    res.redirect(302, dich)
  })
)

/// Danh sách đầy đủ cho trang quản trị - gồm cả dự án chưa công bố.
app.get(
  '/api/admin/projects',
  largePageRateLimit({
    name: 'admin/projects page_size lớn',
    identify: (req) => req.user?.preferred_username || req.user?.sub,
  }),
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    // `?trash=1` xem thùng rác. Mặc định ẩn đã xoá: trang quản trị mà trộn lẫn
    // dự án còn sống với dự án đã xoá là cách để một ngày nào đó sửa nhầm cái
    // đã bỏ đi rồi tưởng mình vừa sửa cái đang chạy.
    const trash = req.query.trash === '1'
    // Thùng rác và danh sách sống là HAI tập khác nhau, nên `where` của phép
    // đếm phải là chính `where` của truy vấn - đếm lệch làm dòng tóm tắt nói
    // một đằng, bảng hiện một nẻo.
    const where = trash ? { deletedAt: { not: null } } : { deletedAt: null }
    const paging = parsePaging(req.query)
    const [total, projects] = await Promise.all([
      prisma.project.count({ where }),
      prisma.project.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        skip: paging.skip,
        take: paging.take,
      }),
    ])
    res.json({ data: projects, meta: pageMeta(total, paging) })
  })
)

/// Đọc và kiểm thân request của một bản phát hành.
///
/// ──────────────────────────────────────────────────────────────────────────────
/// BA BẤT BIẾN ĐƯỢC KIỂM Ở ĐÂY, VÀ CẢ BA ĐỀU TỪNG LÀ LỖ IM LẶNG Ở CHỖ KHÁC
/// ──────────────────────────────────────────────────────────────────────────────
///
///   1. Phải có ĐÚNG MỘT trong `storageKey` / `externalUrl`. Không có cái nào
///      thì nút tải chết; có cả hai thì không ai biết nút dẫn đi đâu, và route
///      tải sẽ im lặng chọn `storageKey`.
///   2. `signature` KHÔNG ĐƯỢC đứng một mình. Chữ ký không nói nó được ký bằng
///      khoá nào là chữ ký không kiểm được sau lần xoay khoá đầu tiên - và vòng
///      khoá của repo này CÓ xoay (`RELEASE_SIGNING_KEYS_RETIRED`). Nên
///      `signature` đòi `signingKid`, và cả hai đòi `sha256` vì chữ ký là chữ ký
///      CỦA chuỗi sha256.
///   3. `sha256` phải đúng hình dạng 64 ký tự thập lục phân. Một checksum sai
///      hình dạng còn tệ hơn không có: người tải chạy `sha256sum`, thấy không
///      khớp, và kết luận tệp đã bị can thiệp.
function readReleaseBody(
  body: unknown,
  opts: { partial: boolean }
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>
  const data: Record<string, unknown> = {}

  const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string).trim() : undefined)

  const version = str('version')
  const platform = str('platform')

  if (!opts.partial) {
    if (!version) return { ok: false, error: 'thiếu version' }
    if (!platform) return { ok: false, error: 'thiếu platform' }
  }
  if (version !== undefined) data.version = version
  if (platform !== undefined) {
    if (!RELEASE_PLATFORMS.has(platform))
      return { ok: false, error: `platform không hợp lệ: ${platform}` }
    data.platform = platform
  }

  const channel = str('channel')
  if (channel !== undefined) {
    if (!RELEASE_CHANNELS.has(channel))
      return { ok: false, error: `channel không hợp lệ: ${channel}` }
    data.channel = channel
  }

  // `arch` tách riêng khỏi nhóm dưới: nó KHÔNG nhận null. Cột này là NOT NULL
  // với mặc định chuỗi rỗng, vì một `arch` NULL làm ràng buộc UNIQUE mất tác
  // dụng ở đúng trường hợp phổ biến nhất (SQL: NULL != NULL). Gửi null hay bỏ
  // trống đều quy về ''.
  if (b.arch !== undefined) data.arch = b.arch === null ? '' : str('arch') || ''

  for (const k of ['storageKey', 'externalUrl', 'fileName', 'minOsVersion']) {
    if (b[k] === null) data[k] = null
    else {
      const v = str(k)
      if (v !== undefined) data[k] = v || null
    }
  }

  if (b.releaseNotesMd !== undefined) data.releaseNotesMd = String(b.releaseNotesMd ?? '')

  if (b.fileSize !== undefined && b.fileSize !== null) {
    const n = parseInt(String(b.fileSize), 10)
    if (Number.isNaN(n) || n < 0) return { ok: false, error: 'fileSize phải là số không âm' }
    data.fileSize = n
  }

  const sha = str('sha256')
  if (sha !== undefined) {
    if (sha && !/^[0-9a-f]{64}$/i.test(sha))
      return { ok: false, error: 'sha256 phải là 64 ký tự thập lục phân' }
    data.sha256 = sha ? sha.toLowerCase() : null
  }

  // Chữ ký do MÁY CHỦ tạo, không bao giờ nhận từ client (§6.6, 05/11/2026).
  //
  // Trước đó form quản trị có ô dán `signature` + `signingKid`. Một chữ ký dán
  // tay không ai kiểm: nó có thể ký một sha256 khác, bằng một khoá không có
  // trong JWKS, và trang tải vẫn hiện "Đã ký Ed25519". Nay `kyLaiNeuCo()` ký
  // mỗi lần ghi, bằng chính vòng khoá phát hành ở JWKS.
  if (b.signature !== undefined || b.signingKid !== undefined)
    return {
      ok: false,
      error: 'signature/signingKid do máy chủ tạo khi ghi, không nhận từ client',
    }

  // `publishedAt` là CÔNG TẮC công bố. Nhận boolean cho tiện gọi từ giao diện
  // (`published: true`) và nhận cả mốc thời gian tường minh.
  if (b.published !== undefined) data.publishedAt = b.published ? new Date() : null
  else if (b.publishedAt !== undefined) {
    if (b.publishedAt === null) data.publishedAt = null
    else {
      const d = new Date(b.publishedAt as string)
      if (Number.isNaN(d.getTime()))
        return { ok: false, error: 'publishedAt không phải ngày hợp lệ' }
      data.publishedAt = d
    }
  }

  return { ok: true, data }
}

/// Kiểm ba bất biến trên giá trị SAU khi ghép, không trên thân request.
///
/// Phải làm trên giá trị đã ghép vì PATCH chỉ gửi phần thay đổi: một PATCH đặt
/// `signature` mà không gửi `signingKid` vẫn hợp lệ nếu bản ghi đã có `kid`.
/// Kiểm trên thân request sẽ từ chối oan đúng trường hợp đó.
function kiemBatBienRelease(m: {
  storageKey?: unknown
  externalUrl?: unknown
  sha256?: unknown
  signature?: unknown
  signingKid?: unknown
  publishedAt?: unknown
}): string | null {
  const coKhoa = Boolean(m.storageKey)
  const coUrl = Boolean(m.externalUrl)
  if (!coKhoa && !coUrl) return 'phải có storageKey (tệp đã tải lên) hoặc externalUrl'
  if (coKhoa && coUrl) return 'chỉ được một trong storageKey hoặc externalUrl, không cả hai'
  if (m.signature && !m.signingKid)
    return 'signature phải đi kèm signingKid - chữ ký không nói được ký bằng khoá nào thì không kiểm được sau khi xoay khoá'
  if (m.signature && !m.sha256) return 'signature là chữ ký CỦA sha256, nên phải có sha256'
  // Tệp trong R2 chưa NIÊM PHONG (máy chủ chưa đọc lại để tính sha256) thì không
  // được công bố: nút tải sẽ phát một tệp không ai đối chiếu được.
  if (coKhoa && m.publishedAt && !m.sha256)
    return 'tệp chưa niêm phong (chưa có sha256 do máy chủ tính) - bấm "Niêm phong" trước khi công bố'
  return null
}

/// Ký bản phát hành nếu nó có sha256; xoá chữ ký nếu không.
///
/// Payload ký gồm cả danh tính bản phát hành, không chỉ sha256: chữ ký trên MỘT
/// chuỗi sha256 trần thì bê được sang bất kỳ bản nào khác cùng tệp ("bản 0.9
/// beta" mượn chữ ký của "bản 1.0 stable"). Ký lại MỖI lần ghi để payload không
/// bao giờ lệch khỏi hàng trong database.
function kyLaiNeuCo(
  slug: string,
  m: Record<string, unknown>
): { signature: string | null; signingKid: string | null } {
  if (!m.sha256) return { signature: null, signingKid: null }
  const payload = {
    typ: 'tsudev-release',
    project: slug,
    version: m.version,
    platform: m.platform,
    channel: m.channel ?? 'STABLE',
    arch: (m.arch as string) || null,
    fileName: m.fileName ?? null,
    fileSize: m.fileSize ?? null,
    sha256: m.sha256,
    iat: Math.floor(Date.now() / 1000),
  }
  return { signature: releaseSigning.sign(payload), signingKid: releaseSigning.kid }
}

/// Tệp trong R2 thì sha256 CHỈ đến từ máy chủ (đường niêm phong), không từ client.
///
/// Với `externalUrl` (WEB/SOURCE) không có tệp nào để máy chủ đọc lại, nên chủ dự
/// án được khai sha256 bằng tay - và máy chủ ký lời khai đó như một lời xác nhận.
/// Với `storageKey` thì có: nhận sha256 từ client ở đây là ký một con số thay vì
/// ký tệp thật (xem objectStore.ts).
function shaTuClientChoTep(
  ghep: Record<string, unknown>,
  than: Record<string, unknown> = ghep
): string | null {
  if (ghep.storageKey && than.sha256)
    return 'sha256 của tệp trong R2 do máy chủ tính (Niêm phong), không nhận từ client'
  return null
}

/// `storageKey` phải nằm dưới `releases/<slug>/` của ĐÚNG dự án (§3.3, 05/11/2026).
///
/// `storageKey` do `upload-url` cấp nhưng đi vòng qua client rồi mới quay lại ở
/// bước tạo/sửa. Không kiểm thì một bản phát hành của dự án A trỏ được vào tệp
/// của dự án B (hay bất kỳ object nào trong bucket), và niêm phong sẽ ký tệp đó
/// dưới tên dự án A. Chặn cả đoạn rỗng, `.` và `..`: khoá S3 không chuẩn hoá
/// đường dẫn, nhưng một khoá trông như leo thư mục thì không có lý do để nhận.
function loiKhoaKhongThuocDuAn(slug: string, key: unknown): string | null {
  if (typeof key !== 'string' || !key) return null
  const tienTo = `releases/${slug}/`
  const sai =
    !slug ||
    !key.startsWith(tienTo) ||
    key.length === tienTo.length ||
    key.includes('\\') ||
    key.split('/').some((d) => d === '' || d === '.' || d === '..')
  return sai
    ? `storageKey phải nằm dưới ${tienTo} (khoá do upload-url của chính dự án này cấp)`
    : null
}

/// Danh sách phát hành cho trang quản trị - GỒM CẢ bản nháp và bản đã xoá mềm.
app.get(
  '/api/admin/projects/:slug/releases',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const project = await prisma.project.findUnique({
      where: { slug: String(req.params.slug || '') },
      select: { id: true },
    })
    if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' })
    const releases = await prisma.projectRelease.findMany({
      where: { projectId: project.id },
      orderBy: [{ createdAt: 'desc' }],
    })
    res.json(releases)
  })
)

app.post(
  '/api/admin/projects/:slug/releases',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const project = await prisma.project.findUnique({
      where: { slug: String(req.params.slug || '') },
      select: { id: true },
    })
    if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' })

    const parsed = readReleaseBody(req.body, { partial: false })
    if (!parsed.ok) return res.status(400).json({ error: parsed.error })
    const loiSha = shaTuClientChoTep(parsed.data)
    if (loiSha) return res.status(400).json({ error: loiSha })
    const loiKhoa = loiKhoaKhongThuocDuAn(String(req.params.slug), parsed.data.storageKey)
    if (loiKhoa) return res.status(400).json({ code: 'STORAGE_KEY_SAI_DU_AN', error: loiKhoa })
    const loi = kiemBatBienRelease(parsed.data)
    if (loi) return res.status(400).json({ error: loi })

    try {
      const r = await prisma.projectRelease.create({
        data: {
          ...parsed.data,
          ...kyLaiNeuCo(String(req.params.slug), parsed.data),
          projectId: project.id,
        } as Prisma.ProjectReleaseUncheckedCreateInput,
      })
      res.status(201).json(r)
    } catch (e) {
      // P2002 = vi phạm ràng buộc UNIQUE. Trả 409 thay vì 500: bấm hai lần nút
      // "Tạo bản phát hành" là chuyện thường, và một mã 500 làm người ta tưởng
      // hệ thống hỏng rồi thử lại lần thứ ba.
      if ((e as { code?: string }).code === 'P2002')
        return res.status(409).json({
          error: 'Đã có bản phát hành cùng phiên bản, nền tảng và kiến trúc cho dự án này',
        })
      throw e
    }
  })
)

app.patch(
  '/api/admin/releases/:id',
  asyncHandler(async (req, res) => {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    const current = await prisma.projectRelease.findUnique({ where: { id: String(req.params.id) } })
    if (!current) return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })

    const parsed = readReleaseBody(req.body, { partial: true })
    if (!parsed.ok) return res.status(400).json({ error: parsed.error })

    // Trung tâm an ninh (B3): bản đang thu hồi hoặc có sự cố (lệch toàn vẹn, nghi
    // mã độc) KHÔNG công bố được, và KHÔNG đổi tệp được - tệp đó là bằng chứng
    // điều tra, và phiên bản đã ký là bất biến (muốn sửa thì phát hành bản mới).
    const coSuCo = Boolean(current.revokedAt) || current.securityState !== 'OK'
    if (coSuCo && parsed.data.publishedAt)
      return res.status(409).json({
        code: 'KHONG_CONG_BO_DUOC',
        error: current.revokedAt
          ? 'bản phát hành đã bị thu hồi - khôi phục ở /admin/release-security trước'
          : `bản phát hành đang có sự cố an ninh (${current.securityState}) - không công bố được`,
      })
    if (
      coSuCo &&
      parsed.data.storageKey !== undefined &&
      parsed.data.storageKey !== current.storageKey
    )
      return res.status(409).json({
        code: 'GIU_TEP_DIEU_TRA',
        error: 'bản đang thu hồi/có sự cố giữ nguyên tệp để điều tra - phát hành phiên bản mới',
      })

    const ghep: Record<string, unknown> = { ...current, ...parsed.data }
    const loiSha = shaTuClientChoTep(ghep, parsed.data)
    if (loiSha) return res.status(400).json({ error: loiSha })

    const project = await prisma.project.findUnique({
      where: { id: current.projectId },
      select: { slug: true },
    })
    const slug = project?.slug ?? ''
    if (parsed.data.storageKey) {
      const loiKhoa = loiKhoaKhongThuocDuAn(slug, parsed.data.storageKey)
      if (loiKhoa) return res.status(400).json({ code: 'STORAGE_KEY_SAI_DU_AN', error: loiKhoa })
    }

    // Đổi NỀN TẢNG của bản có tệp trong R2: loại tệp phải hợp với nền tảng mới,
    // và checksum + chữ ký cũ phải bỏ. Chữ ký phủ `platform`, nên giữ sha256 rồi
    // ký lại là chứng thực "bản WINDOWS" cho một tệp chỉ từng được kiểm magic
    // bytes như một `.apk` (lỗi qa-test tìm ra ở A3, 05/11/2026). Đuôi không
    // hợp ⇒ 422, không ghi gì; hợp ⇒ xoá, buộc niêm phong lại (seal kiểm magic
    // bytes theo nền tảng mới).
    const doiNenTang =
      parsed.data.platform !== undefined && parsed.data.platform !== current.platform
    if (doiNenTang && ghep.storageKey) {
      const nenTang = String(parsed.data.platform)
      if (!loaiTepPhatHanh(nenTang, String(ghep.storageKey)))
        return res.status(422).json({
          code: 'DUOI_TEP_KHONG_CHO_PHEP',
          error: `tệp hiện tại không thuộc danh sách trắng của ${nenTang} - chỉ nhận: ${
            (RELEASE_FILE_TYPES[nenTang] ?? []).map((l) => l.duoi).join(' ') || '(không có tệp)'
          }`,
        })
    }
    // Đổi tệp (storageKey mới) thì checksum cũ không còn là của tệp này nữa:
    // xoá, buộc niêm phong lại. Đổi nền tảng của tệp R2 cũng vậy (xem trên).
    if (
      (parsed.data.storageKey !== undefined && parsed.data.storageKey !== current.storageKey) ||
      (doiNenTang && ghep.storageKey)
    ) {
      ghep.sha256 = null
      ghep.fileSize = null
      parsed.data.sha256 = null
      parsed.data.fileSize = null
    }
    // Chữ ký cũ không tính: `kyLaiNeuCo()` thay nó ngay dưới đây.
    const loi = kiemBatBienRelease({ ...ghep, signature: null, signingKid: null })
    if (loi) return res.status(400).json({ error: loi })

    const r = await prisma.projectRelease.update({
      where: { id: current.id },
      data: {
        ...parsed.data,
        ...kyLaiNeuCo(slug, ghep),
      } as Prisma.ProjectReleaseUncheckedUpdateInput,
    })
    if (Boolean(current.publishedAt) !== Boolean(r.publishedAt))
      await anNinh.ghiNhatKy(
        tacNhanCua(admin),
        r.publishedAt ? 'RELEASE_PUBLISH' : 'RELEASE_UNPUBLISH',
        r,
        slug
      )
    res.json(r)
  })
)

/// XOÁ MỀM. Đặt `deletedAt`, không DELETE thật.
///
/// Lý do giống hệt `Project`: một bản phát hành đã công bố có thể đã được người
/// ta tải về và đang đối chiếu checksum. Xoá cứng thì checksum đó biến thành
/// không kiểm được, và người tải không có cách nào biết tệp trên máy họ là thật
/// hay giả.
app.delete(
  '/api/admin/releases/:id',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const current = await prisma.projectRelease.findUnique({ where: { id: String(req.params.id) } })
    if (!current) return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })
    if (current.deletedAt) return res.status(409).json({ error: 'Bản phát hành đã bị xoá' })
    await prisma.projectRelease.update({
      where: { id: current.id },
      data: { deletedAt: new Date() },
    })
    res.json({ ok: true })
  })
)

/// Cấp URL tải tệp phát hành LÊN thẳng R2 (§6.6).
///
/// Tệp đi THẲNG từ trình duyệt vào bucket, không qua Worker hay Render: Worker
/// giới hạn thân request 100 MB, Render free có 512 MB RAM, còn bản cài đặt có
/// thể lớn hơn cả hai. Khoá do MÁY CHỦ đặt (không nhận khoá từ client) và gắn
/// một đoạn ngẫu nhiên, để hai lần tải cùng tên tệp không ghi đè lên nhau - tệp
/// cũ có thể đang là đích của một bản đã công bố với checksum đã phát ra ngoài.
///
/// Siết tải lên (§3.3 kế hoạch ATTT, đóng G3 - 05/11/2026):
///   - `platform` + `fileName`: đuôi phải nằm trong danh sách TRẮNG của nền tảng
///     (`RELEASE_FILE_TYPES`, objectStore.ts).
///   - `fileSize` (số nguyên dương, BẮT BUỘC) được KÝ vào URL (`Content-Length`):
///     PUT có kích thước khác bị kho từ chối. Vượt trần nền tảng ⇒ 413.
///   - `contentType` do máy chủ suy từ đuôi và cũng được ký vào URL. Client gửi
///     `contentType` ⇒ 400, cùng khuôn với `signature`/`sha256`: trường do máy
///     chủ quyết thì từ chối thẳng, không lặng lẽ bỏ qua - bỏ qua thì client
///     tưởng giá trị của nó được dùng.
/// Lỗi trả `{ error, code }` - `code` ổn định để giao diện rẽ nhánh, `error` để đọc.
app.post(
  '/api/admin/projects/:slug/releases/upload-url',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const project = await prisma.project.findUnique({
      where: { slug: String(req.params.slug || '') },
      select: { slug: true },
    })
    if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' })

    const b = (req.body ?? {}) as Record<string, unknown>
    if (b.contentType !== undefined)
      return res.status(400).json({
        code: 'CONTENT_TYPE_DO_MAY_CHU',
        error: 'contentType do máy chủ suy từ đuôi tệp, không nhận từ client',
      })
    const fileName = typeof b.fileName === 'string' ? b.fileName.trim() : ''
    if (!fileName) return res.status(400).json({ code: 'THIEU_FILE_NAME', error: 'thiếu fileName' })

    const platform = typeof b.platform === 'string' ? b.platform.trim() : ''
    if (!RELEASE_PLATFORMS.has(platform))
      return res.status(400).json({
        code: 'PLATFORM_KHONG_HOP_LE',
        error: platform ? `platform không hợp lệ: ${platform}` : 'thiếu platform',
      })
    const dsLoai = RELEASE_FILE_TYPES[platform]
    if (!dsLoai)
      return res.status(400).json({
        code: 'NEN_TANG_KHONG_CO_TEP',
        error: `nền tảng ${platform} không có tệp tải lên - dùng đường dẫn ngoài (externalUrl)`,
      })

    // Chỉ nhận số JSON: chuỗi "123abc" mà parseInt cho qua là đúng loại lời khai
    // mơ hồ mà một con số được ký vào URL không được phép mang.
    const fileSize = b.fileSize
    if (typeof fileSize !== 'number' || !Number.isSafeInteger(fileSize) || fileSize <= 0)
      return res.status(400).json({
        code: 'FILE_SIZE_KHONG_HOP_LE',
        error: 'fileSize phải là số nguyên dương (số byte của tệp sẽ tải lên)',
      })

    const loai = loaiTepPhatHanh(platform, fileName)
    if (!loai)
      return res.status(400).json({
        code: 'DUOI_TEP_KHONG_CHO_PHEP',
        error: `đuôi tệp không được phép cho ${platform} - chỉ nhận: ${dsLoai
          .map((l) => l.duoi)
          .join(' ')}`,
      })

    const maxBytes = MAX_RELEASE_BYTES[platform] ?? 0 // nền tảng không có trần ⇒ fail closed
    if (fileSize > maxBytes)
      return res.status(413).json({
        code: 'VUOT_TRAN_KICH_THUOC',
        error: `tệp ${fileSize} byte vượt trần ${maxBytes} byte của ${platform}`,
      })

    const key = `releases/${project.slug}/${randomBytes(6).toString('hex')}/${tenTepTrongKho(
      fileName,
      loai
    )}`
    const url = await objectStore.presignPut(key, loai.contentType, fileSize)
    // `contentType` và `fileSize` trả về là thứ ĐÃ KÝ vào URL: PUT phải mang đúng
    // `Content-Type` này và đúng chừng ấy byte, lệch là kho trả 403.
    res.json({ url, key, contentType: loai.contentType, fileSize, maxBytes })
  })
)

/// NIÊM PHONG một bản phát hành có tệp trong R2: máy chủ đọc lại trọn object,
/// tính sha256 + dung lượng THẬT, rồi ký bằng khoá phát hành (§6.6).
///
/// Tách khỏi POST tạo vì đọc lại một tệp vài trăm MB mất thời gian, và một lượt
/// niêm phong thất bại (tệp chưa lên xong, R2 chập chờn) phải thử lại được mà
/// không tạo lại bản phát hành. Gọi lại nhiều lần là an toàn - kết quả như nhau.
///
/// Trước khi ký, kiểm loại tệp (§3.3, G3): đuôi của `storageKey` phải thuộc danh
/// sách trắng của nền tảng, dung lượng thật không vượt trần, và byte đầu/cuối -
/// lấy trong CHÍNH lượt đọc đang băm - phải khớp loại mà đuôi tuyên bố. Lệch ⇒
/// 422 kèm `code`, không ghi gì, không ký. `storageKey` do client gửi lại ở bước
/// tạo, nên đuôi được kiểm lại ở đây chứ không tin lớp `upload-url`.
app.post(
  '/api/admin/releases/:id/seal',
  asyncHandler(async (req, res) => {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    const current = await prisma.projectRelease.findUnique({
      where: { id: String(req.params.id) },
      include: { project: { select: { slug: true } } },
    })
    if (!current) return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })
    if (current.deletedAt) return res.status(409).json({ error: 'Bản phát hành đã bị xoá' })
    if (!current.storageKey)
      return res
        .status(409)
        .json({ error: 'Chỉ niêm phong được bản có tệp trong R2 (không phải đường dẫn ngoài)' })
    // Niêm phong lại một tệp ĐÃ LỆCH là KÝ tệp bị thay - chính thứ cơ chế này tồn
    // tại để chặn. Bản thu hồi giữ nguyên trạng thái để điều tra.
    if (current.revokedAt || current.securityState === 'LECH_TOAN_VEN')
      return res.status(409).json({
        code: 'KHONG_NIEM_PHONG_LAI',
        error: current.revokedAt
          ? 'bản đã thu hồi không niêm phong lại được'
          : 'tệp đang lệch toàn vẹn - không ký lại tệp bị thay; phát hành phiên bản mới',
      })

    const loiKhoa = loiKhoaKhongThuocDuAn(current.project.slug, current.storageKey)
    if (loiKhoa) return res.status(422).json({ code: 'STORAGE_KEY_SAI_DU_AN', error: loiKhoa })

    const loai = loaiTepPhatHanh(current.platform, current.storageKey)
    if (!loai)
      return res.status(422).json({
        code: 'DUOI_TEP_KHONG_CHO_PHEP',
        error: `đuôi tệp không được phép cho ${current.platform} - chỉ nhận: ${
          (RELEASE_FILE_TYPES[current.platform] ?? []).map((l) => l.duoi).join(' ') ||
          '(không có tệp)'
        }`,
      })

    let doc: Awaited<ReturnType<typeof objectStore.hashObject>>
    try {
      doc = await objectStore.hashObject(current.storageKey)
    } catch (e) {
      console.error('[content] niêm phong: không đọc được object', current.storageKey, e)
      return res.status(502).json({
        error: 'Không đọc được tệp trong kho - tệp đã tải lên xong chưa? Thử lại sau giây lát.',
      })
    }

    const maxBytes = MAX_RELEASE_BYTES[current.platform] ?? 0 // nền tảng không có trần ⇒ fail closed
    if (doc.size > maxBytes)
      return res.status(422).json({
        code: 'VUOT_TRAN_KICH_THUOC',
        error: `tệp trong kho ${doc.size} byte vượt trần ${maxBytes} byte của ${current.platform}`,
      })
    if (!loai.khop(doc.head, doc.tail)) {
      console.warn(
        '[content] niêm phong: tệp sai loại',
        current.storageKey,
        doc.head.toString('hex')
      )
      return res.status(422).json({
        code: 'SAI_LOAI_TEP',
        error: `nội dung tệp không phải ${loai.duoi} (mong đợi ${loai.dauHieu}) - từ chối niêm phong`,
      })
    }

    // Tệp ĐÃ niêm phong mà băm lại ra số khác ⇒ bị thay trong kho. Khoá object do
    // máy chủ cấp, ngẫu nhiên cho MỖI lượt tải lên, và đổi tệp hợp lệ đi qua PATCH
    // storageKey (xoá sha256 cũ) - nên cùng một khoá không bao giờ có tệp mới hợp
    // lệ. Trước 06/11/2026 nhánh này ký luôn tệp mới: "gọi lại nhiều lần là an
    // toàn" đúng với kho chập chờn, nhưng biến nút Niêm phong thành nút hợp thức
    // hoá tệp bị thay.
    const actor = tacNhanCua(admin)
    if (current.sha256 && current.sha256 !== doc.sha256) {
      await anNinh.danhDauLech(
        current,
        actor,
        `niêm phong lại: kho ${doc.sha256} (${doc.size} B) ≠ đã ký ${current.sha256}`
      )
      return res.status(409).json({
        code: 'LECH_TOAN_VEN',
        error:
          'tệp trong kho KHÔNG khớp sha256 đã niêm phong - đã đánh dấu lệch toàn vẹn và gỡ công bố',
      })
    }

    const { project, ...hang } = current
    const ghep: Record<string, unknown> = { ...hang, sha256: doc.sha256, fileSize: doc.size }
    const r = await prisma.projectRelease.update({
      where: { id: current.id },
      data: {
        sha256: doc.sha256,
        fileSize: doc.size,
        lastIntegrityAt: new Date(),
        ...kyLaiNeuCo(project.slug, ghep),
      },
    })
    await anNinh.ghiNhatKy(actor, 'RELEASE_SEAL', r, project.slug, `sha256=${doc.sha256}`)
    // Quét mã độc (G4): tra BĂM trên VirusTotal. Có phát hiện ⇒ NGHI_MA_DOC, chặn
    // công bố. Thiếu khoá ⇒ ghi CHUA_QUET, không chặn, không giả vờ đã quét.
    const scan = await anNinh.traVirusTotal(doc.sha256)
    await anNinh.apDungKetQuaQuet({ ...r, project }, scan, actor)
    res.json(await prisma.projectRelease.findUnique({ where: { id: r.id } }))
  })
)

/// CP1: bộ đếm khoá origin `X-Tsu-Edge` (lượt không qua biên theo lý do/tiền tố/loại UA) - bằng chứng để chuyển
/// `EDGE_MODE=chan`. Bộ đếm nằm trong bộ nhớ tiến trình (`since` = lần khởi động); log Render giữ dòng đầu mỗi khoá.
app.get(
  '/api/admin/edge-stats',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    res.setHeader('Cache-Control', 'no-store')
    res.json(edgeStats())
  })
)

// ---------------------------------------------------------------------------
// TRUNG TÂM AN NINH PHÁT HÀNH (docs/security-plan.md §3, B3)
//
// Mọi route dưới /api/admin tự gọi requireAdmin() (vai trò từ DB + ép TOTP).
// Thu hồi / khôi phục / ký lại còn đòi STEP-UP (TOTP < 5 phút, `requireStepUp`)
// và lý do bắt buộc. Trạng thái an ninh tính Ở MÁY CHỦ (`trangThaiAnNinh`).
// ---------------------------------------------------------------------------

const TRANG_THAI_AN_NINH: readonly anNinh.TrangThaiAnNinh[] = [
  'OK',
  'CHUA_NIEM_PHONG',
  'KHOA_DA_NGHI',
  'LECH_TOAN_VEN',
  'NGHI_MA_DOC',
  'DA_THU_HOI',
  'CHU_KY_LOI',
  'DUONG_DAN_NGOAI',
]

/** Lý do thu hồi/khôi phục: bắt buộc, đủ dài để còn nghĩa khi đọc lại sau nửa năm. */
function docLyDo(body: unknown): string | null {
  const v = (body ?? {}) as Record<string, unknown>
  const lyDo = typeof v.reason === 'string' ? v.reason.trim() : ''
  return lyDo.length >= 10 && lyDo.length <= 500 ? lyDo : null
}

/// Bảng kê tài sản: mọi bản phát hành chưa xoá + trạng thái an ninh tính ở máy
/// chủ. Lọc `project` (slug), `platform`, `state`; phân trang `page`/`page_size`.
/// Lọc theo trạng thái làm TRONG bộ nhớ vì trạng thái là giá trị tính (kiểm chữ
/// ký), không phải cột - số bản phát hành của một người vận hành là hàng chục.
app.get(
  '/api/admin/release-security',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const paging = parsePaging(req.query)
    const slug = qStr(req.query.project)?.trim()
    const platform = qStr(req.query.platform)?.trim()
    const state = qStr(req.query.state)?.trim()
    if (platform && !RELEASE_PLATFORMS.has(platform))
      return res.status(400).json({ error: `platform không hợp lệ: ${platform}` })
    if (state && !TRANG_THAI_AN_NINH.includes(state as anNinh.TrangThaiAnNinh))
      return res.status(400).json({ error: `state không hợp lệ: ${state}` })

    const rows = await prisma.projectRelease.findMany({
      where: {
        deletedAt: null,
        ...(slug ? { project: { slug } } : {}),
        ...(platform ? { platform: platform as Prisma.ProjectReleaseWhereInput['platform'] } : {}),
      },
      include: { project: { select: { slug: true, name: true } } },
      orderBy: [{ createdAt: 'desc' }],
    })
    const now = Date.now()
    const all = rows.map((r) => {
      const tt = anNinh.trangThaiAnNinh(r)
      return {
        id: r.id,
        project: r.project,
        version: r.version,
        channel: r.channel,
        platform: r.platform,
        arch: r.arch || null,
        fileName: r.fileName,
        fileSize: r.fileSize,
        sha256: r.sha256,
        signingKid: r.signingKid,
        hasFile: Boolean(r.storageKey),
        externalUrl: r.externalUrl,
        createdAt: r.createdAt,
        publishedAt: r.publishedAt,
        downloadCount: r.downloadCount,
        lastIntegrityAt: r.lastIntegrityAt,
        integrityStale:
          Boolean(r.storageKey && r.sha256) &&
          (!r.lastIntegrityAt || now - r.lastIntegrityAt.getTime() > anNinh.TOAN_VEN_QUA_HAN_MS),
        revokedAt: r.revokedAt,
        revokeReason: r.revokeReason,
        scanResult: r.scanResult,
        state: tt.state,
        stateDetail: tt.detail,
      }
    })
    const summary = Object.fromEntries(TRANG_THAI_AN_NINH.map((t) => [t, 0])) as Record<
      anNinh.TrangThaiAnNinh,
      number
    >
    for (const r of all) summary[r.state]++
    const loc = state ? all.filter((r) => r.state === state) : all
    res.json({
      items: loc.slice(paging.skip, paging.skip + paging.take),
      summary,
      currentKid: releaseSigning.kid,
      virusTotalConfigured: Boolean(process.env.VIRUSTOTAL_API_KEY),
      ...pageMeta(loc.length, paging),
    })
  })
)

/// Kiểm chuỗi băm của nhật ký quản trị (G8). Đứt chuỗi = có dòng bị xoá ở giữa.
app.get(
  '/api/admin/release-security/audit-chain',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const kq = await anNinh.kiemChuoiNhatKy()
    res.json({ ok: kq.breaks.length === 0, ...kq })
  })
)

/// Lịch sử một bản phát hành (niêm phong, công bố, kiểm toàn vẹn, thu hồi...),
/// đọc từ nhật ký CHỈ-THÊM.
app.get(
  '/api/admin/releases/:id/history',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const items = await prisma.trustAuditLog.findMany({
      where: { targetType: 'ProjectRelease', targetId: String(req.params.id) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
      select: { id: true, actorName: true, action: true, note: true, createdAt: true },
    })
    res.json({ items })
  })
)

/// Kiểm lại toàn vẹn NGAY (băm lại tệp trong kho, so sha256 đã ký).
app.post(
  '/api/admin/releases/:id/integrity',
  asyncHandler(async (req, res) => {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    const kq = await anNinh.kiemToanVen(String(req.params.id), tacNhanCua(admin))
    if (kq.ketQua === 'BO_QUA' && kq.lyDo === 'không tìm thấy')
      return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })
    if (kq.ketQua === 'LOI') return res.status(502).json({ ...kq, error: kq.lyDo })
    res.json(kq)
  })
)

/// THU HỒI: ẩn khỏi trang công khai, chặn link tải, GIỮ tệp để điều tra.
/// ADMIN + step-up + lý do. Không xoá, không đổi publishedAt (khôi phục trả lại
/// đúng trạng thái công bố trước đó).
app.post(
  '/api/admin/releases/:id/revoke',
  asyncHandler(async (req, res) => {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    if (!requireStepUp(req, res, admin)) return
    const lyDo = docLyDo(req.body)
    if (!lyDo)
      return res.status(400).json({ code: 'THIEU_LY_DO', error: 'lý do bắt buộc, 10-500 ký tự' })
    const r = await prisma.projectRelease.findUnique({
      where: { id: String(req.params.id) },
      include: { project: { select: { slug: true } } },
    })
    if (!r || r.deletedAt) return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })
    if (r.revokedAt) return res.status(409).json({ code: 'DA_THU_HOI', error: 'đã thu hồi rồi' })
    const sau = await prisma.projectRelease.update({
      where: { id: r.id },
      data: { revokedAt: new Date(), revokeReason: lyDo },
    })
    await anNinh.ghiNhatKy(tacNhanCua(admin), 'RELEASE_REVOKE', r, r.project.slug, lyDo)
    res.json(sau)
  })
)

/// KHÔI PHỤC bản đã thu hồi. Cùng mức bảo vệ với thu hồi. Bản còn sự cố an ninh
/// (lệch toàn vẹn, nghi mã độc) vẫn bị bộ lọc công khai chặn sau khi khôi phục.
app.post(
  '/api/admin/releases/:id/restore',
  asyncHandler(async (req, res) => {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    if (!requireStepUp(req, res, admin)) return
    const lyDo = docLyDo(req.body)
    if (!lyDo)
      return res.status(400).json({ code: 'THIEU_LY_DO', error: 'lý do bắt buộc, 10-500 ký tự' })
    const r = await prisma.projectRelease.findUnique({
      where: { id: String(req.params.id) },
      include: { project: { select: { slug: true } } },
    })
    if (!r || r.deletedAt) return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })
    if (!r.revokedAt)
      return res.status(409).json({ code: 'CHUA_THU_HOI', error: 'bản này chưa bị thu hồi' })
    const sau = await prisma.projectRelease.update({
      where: { id: r.id },
      data: { revokedAt: null, revokeReason: null },
    })
    await anNinh.ghiNhatKy(
      tacNhanCua(admin),
      'RELEASE_RESTORE',
      r,
      r.project.slug,
      `${lyDo} (lý do thu hồi trước: ${r.revokeReason ?? '-'})`
    )
    res.json(sau)
  })
)

/// KÝ LẠI bằng khoá hiện hành (sau xoay khoá). OWNER + step-up. Chỉ ký lại
/// sha256 ĐÃ có - không đọc lại tệp; bản có sự cố hoặc chữ ký hỏng thì không.
app.post(
  '/api/admin/releases/:id/resign',
  asyncHandler(async (req, res) => {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    if (admin.role !== 'OWNER')
      return res.status(403).json({ error: 'Chỉ OWNER được ký lại bản phát hành' })
    if (!requireStepUp(req, res, admin)) return
    const r = await prisma.projectRelease.findUnique({
      where: { id: String(req.params.id) },
      include: { project: { select: { slug: true } } },
    })
    if (!r || r.deletedAt) return res.status(404).json({ error: 'Không tìm thấy bản phát hành' })
    const tt = anNinh.trangThaiAnNinh(r)
    if (tt.state !== 'KHOA_DA_NGHI' && tt.state !== 'OK')
      return res.status(409).json({
        code: 'KHONG_KY_LAI_DUOC',
        error: `trạng thái ${tt.state} - chỉ ký lại bản OK hoặc ký bằng khoá đã nghỉ`,
      })
    const { project, ...hang } = r
    const sau = await prisma.projectRelease.update({
      where: { id: r.id },
      data: kyLaiNeuCo(project.slug, hang as Record<string, unknown>),
    })
    await anNinh.ghiNhatKy(
      tacNhanCua(admin),
      'RELEASE_RESIGN',
      r,
      project.slug,
      `${r.signingKid ?? '-'} → ${sau.signingKid}`
    )
    res.json(sau)
  })
)

/// LƯỢT KIỂM THEO LỊCH - chỉ Worker cron `canh-site-cron` gọi (B4).
///
/// Gác bằng bí mật RIÊNG `RELEASE_INTEGRITY_TOKEN` (header
/// `x-release-integrity-token`), KHÔNG bằng INTERNAL_API_TOKEN: BFF cũng giữ
/// token đó và gắn nó vào mọi request nó chuyển tiếp. Thiếu bí mật ⇒ 503 (fail
/// closed - không có chế độ "để trống là mở"). Nằm ngoài /api/admin vì không có
/// người dùng nào đứng sau.
const INTEGRITY_TOKEN = process.env.RELEASE_INTEGRITY_TOKEN || ''
// `_PREV`: xoay không gián đoạn (XK1) - chỉ có tác dụng khi khoá hiện hành có.
const khopTokenKiem = (got: unknown): boolean =>
  Boolean(INTEGRITY_TOKEN) &&
  tokenMatchesAny(got, [INTEGRITY_TOKEN, process.env.RELEASE_INTEGRITY_TOKEN_PREV])
app.post(
  '/api/internal/releases/integrity',
  asyncHandler(async (req, res) => {
    if (!INTEGRITY_TOKEN)
      return res.status(503).json({ error: 'RELEASE_INTEGRITY_TOKEN chưa cấu hình' })
    if (!khopTokenKiem(req.get('x-release-integrity-token')))
      return res.status(401).json({ error: 'sai hoặc thiếu x-release-integrity-token' })
    const b = (req.body ?? {}) as Record<string, unknown>
    const nganSach = Math.min(Math.max(Number(b.budgetMs) || 120_000, 1_000), 600_000)
    const bc = await anNinh.luotKiemTheoLich(nganSach)
    console.log(
      `[release-security] lượt kiểm: ${bc.checked} tệp, khớp ${bc.khop}, lệch ${bc.lech.length}, ` +
        `lỗi ${bc.loi.length}, còn ${bc.conLai}, tra lại VirusTotal ${bc.quetLai}`
    )
    res.json(bc)
  })
)

app.post(
  '/api/admin/projects',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const parsed = readProjectBody(req.body, { partial: false })
    if (!parsed.ok) return res.status(400).json({ error: parsed.error })
    // `partial: false` ⇒ readProjectBody đã chặn thiếu slug/name/summary bằng
    // `return { error }` ở trên. Đây là chỗ DUY NHẤT khẳng định điều đó.
    const data = parsed.data as Prisma.ProjectUncheckedCreateInput

    const clash = await prisma.project.findUnique({ where: { slug: data.slug } })
    if (clash) return res.status(409).json({ error: `slug "${data.slug}" đã tồn tại` })

    const project = await prisma.project.create({ data })
    res.status(201).json(project)
  })
)

app.patch(
  '/api/admin/projects/:slug',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const current = await prisma.project.findUnique({ where: { slug: req.params.slug } })
    if (!current) return res.status(404).json({ error: 'Không tìm thấy dự án' })

    const parsed = readProjectBody(req.body, { partial: true })
    if (!parsed.ok) return res.status(400).json({ error: parsed.error })
    const data = parsed.data

    // Kiểm chéo với giá trị SAU khi ghép, không phải với phần thân request:
    // PATCH chỉ gửi copyrightStatus vẫn phải thoả ràng buộc "REGISTERED cần số".
    const merged = { ...current, ...data }
    if (merged.copyrightStatus === 'REGISTERED' && !merged.copyrightNo)
      return res
        .status(400)
        .json({ error: 'copyrightStatus=REGISTERED thì bắt buộc có copyrightNo' })

    if (data.slug && data.slug !== current.slug) {
      const clash = await prisma.project.findUnique({ where: { slug: data.slug } })
      if (clash) return res.status(409).json({ error: `slug "${data.slug}" đã tồn tại` })
    }

    const project = await prisma.project.update({ where: { id: current.id }, data })
    res.json(project)
  })
)

/**
 * XOÁ MỀM, không phải xoá cứng.
 *
 * Đổi ở đợt 5 của Toà soạn Agent AI. Giữ nguyên động từ DELETE và hình dạng
 * phản hồi để không phá `/admin/projects` đang chạy - thay đổi nằm ở chỗ bản
 * ghi vẫn còn trong DB và khôi phục được.
 *
 * ⚠️ Route này PHẢI đổi TRƯỚC khi trigger tsudev_block_hard_delete được gắn cho
 * bảng Project. Đảo thứ tự là mọi lượt xoá dự án ném lỗi 500 - một tính năng
 * đang chạy được bỗng hỏng vì một migration.
 */
app.delete(
  '/api/admin/projects/:slug',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const current = await prisma.project.findUnique({ where: { slug: req.params.slug } })
    if (!current || current.deletedAt)
      return res.status(404).json({ error: 'Không tìm thấy dự án' })
    await prisma.project.update({ where: { id: current.id }, data: { deletedAt: new Date() } })
    res.json({ ok: true, softDeleted: true })
  })
)

/** Khôi phục từ thùng rác. Chỉ ADMIN, giống mọi đường ghi khác dưới /api/admin. */
app.post(
  '/api/admin/projects/:slug/restore',
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const current = await prisma.project.findUnique({ where: { slug: req.params.slug } })
    if (!current) return res.status(404).json({ error: 'Không tìm thấy dự án' })
    const project = await prisma.project.update({
      where: { id: current.id },
      data: { deletedAt: null },
    })
    res.json(project)
  })
)

// Cò nổ có chủ đích để kiểm thử đường dây cảnh báo (TSD §6.3).
//
// Chặn ở production: endpoint này không cần đăng nhập, và mỗi lần gọi là một
// cảnh báo thật bắn về Telegram/email. Để mở thì bất kỳ ai cũng làm ngập kênh
// trực của đội - thứ khiến cảnh báo thật bị bỏ qua. SEC-11: KHÔNG còn biến môi
// trường nào mở lại nó ở production (cửa `ENABLE_DEBUG_BOOM` cũ đã gỡ);
// `test/debugBoom.test.ts` canh.
if (process.env.NODE_ENV !== 'production') {
  app.get('/debug/boom', () => {
    throw new Error('Boom! Lỗi chủ động để kiểm thử cảnh báo.')
  })
}

// Express chỉ nhận diện đây là middleware xử lý lỗi khi hàm khai đủ 4 tham số;
// bỏ `next` cho hết lint thì toàn bộ xử lý lỗi im lặng ngừng hoạt động.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  const message = err instanceof Error ? err.message : String(err)
  console.error('[content] error', err instanceof Error ? err.stack || message : err)
  // Lỗi do phía gọi (JSON hỏng, thân quá lớn: body-parser đặt `status` 4xx) không phải sự cố, và thông điệp
  // của nó chép một đoạn thân yêu cầu. Không báo động, cũng để người ngoài không làm ngập kênh trực.
  const status = Number((err as { status?: unknown } | null)?.status)
  if (!(status >= 400 && status < 500))
    notify.alert({
      service: 'content-service',
      level: 'error',
      message,
      error: err,
      // Khuôn route, không phải URL thật: URL mang tên người dùng và tham số truy vấn.
      context: `${req.method} ${req.baseUrl}${req.route?.path ?? ' (ngoài route)'}`,
    })
  // Ở production trả chuỗi chung: `err.message` hay mang theo đường dẫn tệp trên
  // máy chủ hoặc tên bảng - thứ giúp người dò tìm dựng bản đồ hệ thống. Chi tiết
  // đã được ghi đầy đủ vào log ở trên.
  if (res && !res.headersSent)
    res
      .status(500)
      .json({ error: process.env.NODE_ENV === 'production' ? 'internal error' : message })
}
// ---------------- INT1-a: nâng `latest` của một kênh ----------------
//
// HAI route, mỗi route MỘT cổng (khuôn của /api/internal/releases/integrity - không rẽ nhánh
// xác thực theo header): pipeline phát hành các repo gọi `/api/pipeline/versions/...` với
// `x-versions-token` = bí mật RIÊNG của đúng sản phẩm (`VERSIONS_RAISE_TOKENS`, VR1 - xem
// `versionsRaiseAuth.ts`; bí mật chung `VERSIONS_RAISE_TOKEN` chỉ còn nhận tới hạn, mỗi lượt ghi
// cảnh báo kiểm toán; vẫn phải qua chốt chặn đo URL; thiếu cấu hình ⇒ 503); ADMIN gọi `/api/admin/versions/...`
// qua BFF (requireAdmin: vai trò từ DB + 2FA). Chốt chặn theo kênh
// (MUST): máy chủ tự GET `url` - 404/không thấy phiên bản ⇒ 409, KHÔNG nâng. Không hạ
// phiên bản (409 `version_not_newer`): hạ là mở khoá lại bản cũ đã bị chặn vì lý do nào đó.
// Mỗi lần nâng ghi TrustAuditLog (ai, từ đâu lên đâu, url, IP) - bất biến.
const raiseCfg = raiseAuth.parseRaiseConfig(
  process.env.VERSIONS_RAISE_TOKENS || '',
  process.env.VERSIONS_RAISE_TOKEN || ''
)
for (const e of raiseCfg.errors) console.error(`[versions] VERSIONS_RAISE_TOKENS bỏ một mục: ${e}`)

// Giới hạn RIÊNG cho hai route này (ngoài directLimit/accountLimit chung của /api): mỗi lượt
// nâng làm máy chủ gọi ra ngoài tới 12 request đo URL.
const versionsLimit = createRateLimit({
  name: 'versions-admin',
  windowMs: 60_000,
  max: Number(process.env.RATE_LIMIT_VERSIONS_MAX) || 30,
  keyOf: peerIp,
})

app.get(
  '/api/admin/versions',
  versionsLimit,
  asyncHandler(async (req, res) => {
    if (!(await requireAdmin(req, res))) return
    const [rows, pre] = await Promise.all([
      prisma.appVersionChannel.findMany({ orderBy: [{ product: 'asc' }, { channel: 'asc' }] }),
      prisma.appVersionPre.findMany({ orderBy: [{ product: 'asc' }, { channel: 'asc' }] }),
    ])
    return res.json({ data: rows, pre, kid: versions.keyId() })
  })
)

/** Phần chung của hai route nâng - người gọi ĐÃ được xác thực trước khi tới đây. */
async function nangPhienBan(
  req: FlatParamsRequest,
  res: Response,
  actor: { id: string; name: string },
  ghiChu = ''
) {
  const { product, channel } = req.params
  const latest = typeof req.body?.latest === 'string' ? req.body.latest.trim() : ''
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : ''
  if (!product || !versions.PRODUCT_RE.test(product)) {
    return res.status(400).json({ error: 'invalid_product' })
  }
  if (!channel || !versions.CHANNEL_RE.test(channel)) {
    return res.status(400).json({ error: 'invalid_channel' })
  }
  if (!versions.VERSION_RE.test(latest)) return res.status(400).json({ error: 'invalid_latest' })
  if (!url && channel !== 'web') return res.status(400).json({ error: 'url_required' })
  if (url.length > 500) return res.status(400).json({ error: 'invalid_url' })

  const prev = await prisma.appVersionChannel.findUnique({
    where: { product_channel: { product, channel } },
  })
  if (prev && versions.compareCore(latest, prev.latest) < 0) {
    return res.status(409).json({ error: 'version_not_newer', current: prev.latest })
  }

  // Luôn chạy (kênh `web` không có url thì verifyDownload tự trả đạt) - không có nhánh nào
  // của dữ liệu người gọi bỏ qua được chốt chặn.
  const v = await versions.verifyDownload(url, latest, channel)
  if (!v.ok) return res.status(409).json({ error: 'download_unverified', reason: v.reason })

  const now = new Date()
  const data = { url: url || null, verifiedAt: now, raisedBy: actor.name }
  // Cùng giao dịch: `latest` và lịch sử (nguồn của `recent`, APP_INTEGRITY 2.6) không bao giờ lệch nhau.
  const [row] = await prisma.$transaction([
    prisma.appVersionChannel.upsert({
      where: { product_channel: { product, channel } },
      create: { product, channel, latest, ...data },
      update: { latest, ...data },
    }),
    prisma.appVersionHistory.upsert({
      where: { product_channel_version: { product, channel, version: latest } },
      create: { product, channel, version: latest, ...data },
      update: data,
    }),
  ])
  await prisma.trustAuditLog.create({
    data: {
      actorId: actor.id,
      actorName: actor.name,
      action: 'versions.raise',
      targetType: 'AppVersionChannel',
      targetId: `${product}/${channel}`,
      targetLabel: `${product}/${channel}`,
      note: `${prev?.latest ?? 'chưa có'} -> ${latest} | url: ${url || '-'} | ip: ${peerIp(req)}${ghiChu}`,
    },
  })
  versions.invalidate()
  return res.json({ data: row })
}

/** HD-0212 (APP_INTEGRITY 2.1.4): nâng `latest_pre` - cùng hợp đồng với `nangPhienBan`, nhánh bản thử riêng. */
async function nangBanThu(
  req: FlatParamsRequest,
  res: Response,
  actor: { id: string; name: string },
  ghiChu = ''
) {
  const { product, channel } = req.params
  const latest = typeof req.body?.latest_pre === 'string' ? req.body.latest_pre.trim() : ''
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : ''
  // Một lượt gọi nâng ĐÚNG một nhánh: gửi cả hai thì không biết `url` là của bản nào.
  if (req.body?.latest !== undefined) return res.status(400).json({ error: 'ambiguous_version' })
  if (!product || !versions.PRODUCT_RE.test(product)) {
    return res.status(400).json({ error: 'invalid_product' })
  }
  if (!channel || !versions.CHANNEL_RE.test(channel)) {
    return res.status(400).json({ error: 'invalid_channel' })
  }
  if (!versionsPre.PRE_CHANNELS.has(channel)) {
    return res.status(400).json({ error: 'pre_channel_unsupported' })
  }
  if (!versions.PRE_VERSION_RE.test(latest)) {
    return res.status(400).json({ error: 'invalid_latest_pre' })
  }
  if (!url) return res.status(400).json({ error: 'url_required' })
  if (url.length > 500) return res.status(400).json({ error: 'invalid_url' })

  const where = { product_channel: { product, channel } }
  const prev = await prisma.appVersionPre.findUnique({ where })
  if (prev && versionsPre.comparePre(latest, prev.latest) < 0) {
    return res.status(409).json({ error: 'version_not_newer', current: prev.latest })
  }
  const v = await versionsPre.verifyPreRelease(url, latest)
  if (!v.ok) return res.status(409).json({ error: 'download_unverified', reason: v.reason })

  const data = { latest, url, verifiedAt: new Date(), raisedBy: actor.name }
  const dich = `${product}/${channel}`
  // Đọc lại dưới khoá: lượt gọi GitHub ở trên dài tới 10 giây, job beta.1 về sau beta.2 không được hạ phiên bản.
  // Nhật ký nằm cùng giao dịch - không có bản nào được nâng mà thiếu dấu vết.
  const kq = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`versions_pre:${dich}`}))`
    const cur = await tx.appVersionPre.findUnique({ where })
    if (cur && versionsPre.comparePre(latest, cur.latest) < 0) return { current: cur.latest }
    const row = await tx.appVersionPre.upsert({
      where,
      create: { product, channel, ...data },
      update: data,
    })
    await tx.trustAuditLog.create({
      data: {
        actorId: actor.id,
        actorName: actor.name,
        action: 'versions.raise_pre',
        targetType: 'AppVersionChannel',
        targetId: dich,
        targetLabel: dich,
        note: `${cur?.latest ?? 'chưa có'} -> ${latest} | url: ${url} | ip: ${peerIp(req)}${ghiChu}`,
      },
    })
    return { row }
  })
  if (!kq.row) return res.status(409).json({ error: 'version_not_newer', current: kq.current })
  versions.invalidate()
  return res.json({ data: kq.row })
}

/** Chọn nhánh theo thân yêu cầu; người gọi ĐÃ qua đúng một cổng xác thực ở route. */
const nang: typeof nangPhienBan = (req, res, actor, ghiChu) =>
  (req.body?.latest_pre !== undefined ? nangBanThu : nangPhienBan)(req, res, actor, ghiChu)

app.post(
  '/api/admin/versions/:product/:channel',
  versionsLimit,
  asyncHandler(async (req, res) => {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    return nang(req, res, { id: admin.id, name: admin.username })
  })
)

app.post(
  // Tiền tố RIÊNG của pipeline (CP3) để bản dựng công khai không phải biết đường `/api/internal`. Đường cũ
  // `/api/internal/versions` đã gỡ ở CP4 sau một nhịp chạy song song.
  '/api/pipeline/versions/:product/:channel',
  versionsLimit,
  asyncHandler(async (req, res) => {
    const { product = '', channel = '' } = req.params
    const kq = raiseAuth.checkRaiseToken(raiseCfg, product, channel, req.get('x-versions-token'))
    if (!kq.ok) return res.status(kq.status).json({ error: kq.error })
    let ghiChu = ''
    if (kq.legacy) {
      // Biết repo nào chưa chuyển sang bí mật riêng (HD-0065 giai đoạn chuyển).
      ghiChu = ` | CẢNH BÁO: bí mật chung VERSIONS_RAISE_TOKEN (nhận tới ${raiseAuth.LEGACY_UNTIL_LABEL})`
      // Chỉ in khi tham số đúng khuôn (không có xuống dòng giả dòng log); sai khuôn thì nangPhienBan trả 400.
      if (versions.PRODUCT_RE.test(product) && versions.CHANNEL_RE.test(channel)) {
        console.warn(
          `[versions] ${product}/${channel} nâng bằng bí mật chung - chuyển sang bí mật riêng (HD-0065)`
        )
      }
    }
    return nang(req, res, { id: kq.actor, name: kq.actor }, ghiChu)
  })
)

// BCND: báo cáo nội dung (POST công khai + /api/admin/reports cho MODERATOR+). Cổng quyền nằm trong từng route.
app.use(reportsRouter({ requireModerator, internalToken: INTERNAL_TOKEN }))

app.use(errorHandler)

/** Chuẩn bị trước khi phục vụ. Chạy ở CẢ hai chế độ: tiến trình riêng và nhúng
 *  trong services/backend-bundle. content-service không có gì phải dựng sẵn -
 *  giữ hàm rỗng để ba service có cùng một hợp đồng khởi tạo. */
async function init() {}

async function startServer() {
  await init()
  // Express 5: lỗi listen đến qua callback - ném để tiến trình chết ồn ào.
  app.listen(Number(port), bindHost, (err?: Error) => {
    if (err) throw err
    console.log(`content-service listening on ${bindHost}:${port}`)
  })
}

// EMBEDDED=1 do services/backend-bundle đặt trước khi require file này: ở chế
// độ gộp chỉ tiến trình cha mở cổng, và chính nó gọi init(). Mở cổng riêng ở
// đây là tranh cổng với cha.
if (process.env.NODE_ENV !== 'test' && !process.env.EMBEDDED) startServer().catch(() => {})

export { app, startServer, init }
