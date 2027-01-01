// VR1 (phần OIDC): xác thực pipeline nâng `latest` bằng token OIDC ngắn hạn của GitHub Actions, thay bí mật dài hạn.
//
// Workflow xin token với `audience` = AUDIENCE rồi gửi ở header `x-versions-oidc`. GitHub ký token, máy chủ kiểm
// bằng khoá công khai của GitHub ⇒ không có gì để lộ, để xoay hay để đồng bộ giữa repo và Render.
//
// Bất biến (test `versionsRaiseOidc.test.ts`):
//  1. Sản phẩm chỉ nâng được từ ĐÚNG repo của nó, so bằng ID số (`repository_id` + `repository_owner_id`): tên repo đổi
//     hoặc bị người khác chiếm lại được, ID thì không.
//  2. Job phải chạy trong Environment `versions` (repo giới hạn ở `main` + thẻ `v*`); máy chủ kiểm lại `ref`, vì cấu
//     hình Environment nằm ở repo khác, lỡ nới ra thì ở đây không ai biết.
//  3. Giới hạn kênh (và trạng thái VÔ HIỆU) của `VERSIONS_RAISE_TOKENS` áp cho cả đường này.
//  4. Không lấy được khoá của GitHub ⇒ 503, không bao giờ cho qua.
import { createRemoteJWKSet, errors, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from 'jose'
import { raiseEntry, type RaiseConfig } from './versionsRaiseAuth'

export const ISSUER = 'https://token.actions.githubusercontent.com'
export const AUDIENCE = 'https://tsumind.com/api/versions/raise-oidc'
const ENVIRONMENT = 'versions'
const MAX_TOKEN = 8192
const REF_RE = /^refs\/(heads\/main|tags\/v[0-9][0-9A-Za-z.-]*)$/

const ORG_TSUMIND = '354357974'
const ORG_TMYLINK = '363902666'
const ORG_GAMELABS = '355348049'

// `channels`: có thì repo chỉ nâng được các kênh đó, dù `VERSIONS_RAISE_TOKENS` không khai giới hạn.
type Repo = { repositoryId: string; ownerId: string; channels?: readonly string[] }

// Mã sản phẩm trên bản kê -> repo được nâng. Thêm sản phẩm: `gh api repos/<chủ>/<repo>` lấy `id` và `owner.id`.
export const REPOS: ReadonlyMap<string, Repo> = new Map<string, Repo>([
  ['compass', { repositoryId: '1436554526', ownerId: ORG_TSUMIND }], // app-la-ban
  ['lotus-share', { repositoryId: '1452208823', ownerId: ORG_TSUMIND }],
  ['qulythuchi', { repositoryId: '1460912048', ownerId: ORG_TSUMIND }],
  ['sounddb', { repositoryId: '1460715187', ownerId: ORG_TSUMIND }], // sound-db
  ['tsucontact', { repositoryId: '1339877346', ownerId: ORG_TSUMIND }],
  ['tsucwico', { repositoryId: '1338814741', ownerId: ORG_TSUMIND }],
  ['tsudisk', { repositoryId: '1460125598', ownerId: ORG_TSUMIND }],
  ['tsufiles', { repositoryId: '1450979746', ownerId: ORG_TSUMIND }],
  ['tsuguard', { repositoryId: '1480444110', ownerId: ORG_TSUMIND }],
  ['tsulich', { repositoryId: '1494504498', ownerId: ORG_TSUMIND }], // app-lich
  ['tsuscan', { repositoryId: '1461766636', ownerId: ORG_TSUMIND }],
  ['tsuswico', { repositoryId: '1338164150', ownerId: ORG_TSUMIND }],
  ['tmylink', { repositoryId: '1292985292', ownerId: ORG_TMYLINK }], // mã mới của tsutmylink (`MA_CU`)
  ['tsutmylink', { repositoryId: '1292985292', ownerId: ORG_TMYLINK }],
  ['tsutramon', { repositoryId: '1450381650', ownerId: ORG_TSUMIND }],
  // Trò chơi TsuGameLabs: đăng ký không khoá bản nào, chỉ lượt nâng `latest` đầu tiên mới có tác dụng.
  ['chu-chim-vo-canh', { repositoryId: '1454732084', ownerId: ORG_GAMELABS }],
  ['hop-nhat-hinh-tron', { repositoryId: '1518532373', ownerId: ORG_GAMELABS }],
  ['lat-manh-ghep', { repositoryId: '1454732186', ownerId: ORG_GAMELABS }],
  // `github` = Android, `windows` = Windows, số bản đi riêng: chỉ nâng kênh khi gói của ĐÚNG nền tảng đã tải được.
  [
    'luyen-go-phim',
    { repositoryId: '1454732441', ownerId: ORG_GAMELABS, channels: ['github', 'windows'] },
  ],
  ['nuicam3d', { repositoryId: '1415677682', ownerId: ORG_GAMELABS }],
  ['noi-hinh-giong-nhau', { repositoryId: '1454732311', ownerId: ORG_GAMELABS }],
  ['xin-chao-nui-cam', { repositoryId: '1454731848', ownerId: ORG_GAMELABS }],
])

export type OidcCheck =
  | { ok: true; id: string; name: string }
  | { ok: false; status: 401 | 403 | 503; error: string; reason?: string }

// jose tự đệm bộ khoá và giãn các lượt tải lại, nên `kid` bịa không làm máy chủ gọi GitHub liên tục.
const githubKeys = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`), {
  timeoutDuration: 5000,
})

// Lỗi do TOKEN (401). Mọi lỗi khác (mạng, GitHub trả lạ) là không kiểm được (503).
const loiToken = (e: unknown): boolean =>
  e instanceof errors.JWTClaimValidationFailed ||
  e instanceof errors.JWTExpired ||
  e instanceof errors.JWTInvalid ||
  e instanceof errors.JWSInvalid ||
  e instanceof errors.JWSSignatureVerificationFailed ||
  e instanceof errors.JOSEAlgNotAllowed ||
  e instanceof errors.JOSENotSupported ||
  e instanceof errors.JWKSNoMatchingKey ||
  e instanceof errors.JWKSMultipleMatchingKeys

export async function checkRaiseOidc(
  cfg: RaiseConfig,
  product: string,
  channel: string,
  token: unknown,
  keys: JWTVerifyGetKey = githubKeys
): Promise<OidcCheck> {
  const bad = (reason?: string): OidcCheck => ({
    ok: false,
    status: 401,
    error: 'invalid_versions_oidc',
    ...(reason ? { reason } : {}),
  })
  if (typeof token !== 'string' || !token || token.length > MAX_TOKEN) return bad()
  const repo = REPOS.get(product)
  if (!repo) return bad()

  let c: JWTPayload
  try {
    const kq = await jwtVerify(token, keys, {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'iat'],
      maxTokenAge: '15m',
      clockTolerance: 30,
    })
    c = kq.payload
  } catch (e) {
    if (loiToken(e)) return bad()
    // Chỉ ghi mã lỗi: thông báo có thể mang nội dung token.
    const code = (e as { code?: unknown } | null)?.code
    console.error(`[versions] không kiểm được token OIDC: ${String(code ?? 'không rõ')}`)
    return { ok: false, status: 503, error: 'oidc_keys_unavailable' }
  }

  // Từ đây chữ ký đã đúng: người gọi là một workflow GitHub thật, nên nói rõ claim nào sai cho dễ sửa.
  if (c.repository_id !== repo.repositoryId || c.repository_owner_id !== repo.ownerId) {
    return bad('repository')
  }
  if (c.environment !== ENVIRONMENT) return bad('environment')
  if (typeof c.ref !== 'string' || !REF_RE.test(c.ref)) return bad('ref')

  const entry = raiseEntry(cfg, product)
  if ([entry?.channels, repo.channels].some((ds) => ds && !ds.includes(channel))) {
    return { ok: false, status: 403, error: 'channel_not_allowed' }
  }
  const run = typeof c.run_id === 'string' && /^\d{1,20}$/.test(c.run_id) ? c.run_id : '?'
  return { ok: true, id: `pipeline:${product}`, name: `pipeline:${product} (oidc run ${run})` }
}
