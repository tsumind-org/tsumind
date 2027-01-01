// VR1 (OIDC) - token GitHub Actions thay bí mật dài hạn. Token thật ký bằng khoá RSA dựng trong test, không mạng.
export {}
const jose = require('jose')
const { createHash } = require('crypto')
const o = require('../src/versionsRaiseOidc')
const { MA_CU, parseRaiseConfig } = require('../src/versionsRaiseAuth')

const EMPTY = parseRaiseConfig('')
const DISK = o.REPOS.get('tsudisk')
let key: unknown
let khac: unknown
let keys: unknown

beforeAll(async () => {
  const a = await jose.generateKeyPair('RS256')
  key = a.privateKey
  khac = (await jose.generateKeyPair('RS256')).privateKey
  const jwk = { ...(await jose.exportJWK(a.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }
  keys = jose.createLocalJWKSet({ keys: [jwk] })
})

const now = () => Math.floor(Date.now() / 1000)
const claims = (x: Record<string, unknown> = {}) => ({
  iss: o.ISSUER,
  aud: o.AUDIENCE,
  iat: now(),
  exp: now() + 300,
  repository_id: DISK.repositoryId,
  repository_owner_id: DISK.ownerId,
  environment: 'versions',
  ref: 'refs/tags/v26.12.2701',
  run_id: '123',
  ...x,
})
const ky = (x?: Record<string, unknown>, k: unknown = key, kid = 'k1') =>
  new jose.SignJWT(claims(x)).setProtectedHeader({ alg: 'RS256', kid }).sign(k)
const check = async (token: unknown, product = 'tsudisk', channel = 'github', cfg = EMPTY) =>
  o.checkRaiseOidc(cfg, product, channel, token, keys)

test('token đúng repo, Environment, ref ⇒ đạt, nhật ký có số lượt chạy', async () => {
  expect(await check(await ky())).toEqual({
    ok: true,
    id: 'pipeline:tsudisk',
    name: 'pipeline:tsudisk (oidc run 123)',
  })
  expect((await check(await ky({ ref: 'refs/heads/main' }))).ok).toBe(true)
})

test.each([
  ['repo khác cùng org', { repository_id: o.REPOS.get('tsufiles').repositoryId }, 'repository'],
  ['trùng repo, khác chủ', { repository_owner_id: '1' }, 'repository'],
  ['ID là số thay vì chuỗi', { repository_id: Number(DISK.repositoryId) }, 'repository'],
  ['Environment khác', { environment: 'release' }, 'environment'],
  ['không có Environment', { environment: undefined }, 'environment'],
  ['nhánh khác', { ref: 'refs/heads/main-gia' }, 'ref'],
  ['pull request', { ref: 'refs/pull/1/merge' }, 'ref'],
  ['thẻ không phải bản phát hành', { ref: 'refs/tags/deploy-2026.12.26.5' }, 'ref'],
])('%s ⇒ 401 nêu claim sai', async (_t, x, reason) => {
  expect(await check(await ky(x))).toEqual({
    ok: false,
    status: 401,
    error: 'invalid_versions_oidc',
    reason,
  })
})

test.each([
  ['audience khác', { aud: 'https://github.com/tsumind-org' }],
  ['issuer khác', { iss: 'https://evil.example' }],
  ['hết hạn', { iat: now() - 600, exp: now() - 120 }],
  ['không có exp', { exp: undefined }],
  ['phát hành quá lâu dù exp còn xa', { iat: now() - 3600, exp: now() + 3600 }],
])('%s ⇒ 401', async (_t, x) => {
  expect(await check(await ky(x))).toEqual({
    ok: false,
    status: 401,
    error: 'invalid_versions_oidc',
  })
})

test('chữ ký khoá khác, kid lạ, alg none/HS256, chuỗi rác, quá dài ⇒ 401', async () => {
  const hs = await new jose.SignJWT(claims())
    .setProtectedHeader({ alg: 'HS256', kid: 'k1' })
    .sign(new TextEncoder().encode('x'.repeat(40)))
  const none = new jose.UnsecuredJWT(claims()).encode()
  const rac = ['a.b.c', '', undefined, 'x'.repeat(9000)]
  for (const t of [await ky({}, khac), await ky({}, key, 'k2'), hs, none, ...rac]) {
    expect(await check(t)).toMatchObject({ ok: false, status: 401 })
  }
})

test('sản phẩm lạ hoặc tên thuộc prototype ⇒ 401', async () => {
  const t = await ky()
  for (const p of ['khong-co', 'constructor', '__proto__', '']) {
    expect(await check(t, p)).toMatchObject({ ok: false, status: 401 })
  }
})

test('giới hạn kênh và trạng thái VÔ HIỆU của VERSIONS_RAISE_TOKENS áp cho cả OIDC', async () => {
  const h = createHash('sha256').update('x').digest('hex')
  const cfg = parseRaiseConfig(`tsudisk:${h}:github`)
  expect((await check(await ky(), 'tsudisk', 'github', cfg)).ok).toBe(true)
  expect(await check(await ky(), 'tsudisk', 'scoop', cfg)).toMatchObject({ status: 403 })
  const voHieu = parseRaiseConfig(`tsudisk:${h}; tsudisk:${h}`)
  expect(await check(await ky(), 'tsudisk', 'github', voHieu)).toMatchObject({ status: 403 })
})

test('không lấy được khoá GitHub ⇒ 503, log không chứa token', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {})
  const token = await ky()
  for (const e of [new jose.errors.JWKSTimeout(), new Error(`hỏng ${token}`)]) {
    const kq = await o.checkRaiseOidc(EMPTY, 'tsudisk', 'github', token, async () => {
      throw e
    })
    expect(kq).toEqual({ ok: false, status: 503, error: 'oidc_keys_unavailable' })
  }
  expect(log).toHaveBeenCalledTimes(2)
  expect(JSON.stringify(log.mock.calls)).not.toContain(token)
  log.mockRestore()
})

test('mã mới tmylink: đúng repo của tsutmylink, chung giới hạn kênh và trạng thái VÔ HIỆU', async () => {
  const r = o.REPOS.get('tsutmylink')
  const token = await ky({ repository_id: r.repositoryId, repository_owner_id: r.ownerId })
  expect((await check(token, 'tmylink')).ok).toBe(true)
  expect(await check(await ky(), 'tmylink')).toMatchObject({ status: 401, reason: 'repository' })
  // Repo đổi chủ 01/01/2027 (ID repo giữ nguyên): token mang chủ cũ (org TsuTmyLINK) phải bị từ chối.
  const chuCu = await ky({ repository_id: r.repositoryId, repository_owner_id: '363902666' })
  expect(r.ownerId).toBe('354357974')
  expect((await check(chuCu, 'tmylink')).ok).toBe(false)
  const h = createHash('sha256').update('x').digest('hex')
  const cfg = parseRaiseConfig(`tsutmylink:${h}:github`)
  expect((await check(token, 'tmylink', 'github', cfg)).ok).toBe(true)
  expect(await check(token, 'tmylink', 'scoop', cfg)).toMatchObject({ status: 403 })
  const voHieu = parseRaiseConfig(`tsutmylink:${h}; tsutmylink:${h}`)
  expect(await check(token, 'tmylink', 'github', voHieu)).toMatchObject({ status: 403 })
})

test('mỗi repo chỉ thuộc một sản phẩm (trừ mã mới khai ở MA_CU); ID là chuỗi số', () => {
  for (const [moi, cu] of MA_CU) {
    expect(o.REPOS.get(moi)).toBeDefined()
    expect(o.REPOS.get(moi)).toEqual(o.REPOS.get(cu))
  }
  const ma = (Array.from(o.REPOS.keys()) as string[]).filter((m) => !MA_CU.has(m))
  const ds = ma.map((m) => o.REPOS.get(m) as { repositoryId: string; ownerId: string })
  expect(new Set(ds.map((r) => r.repositoryId)).size).toBe(ds.length)
  for (const r of ds) expect(`${r.repositoryId}/${r.ownerId}`).toMatch(/^\d+\/\d+$/)
})

test('bảy trò chơi TsuGameLabs đăng ký đúng tổ chức, không trò nào nâng được bằng repo của trò khác', async () => {
  const ma = [
    'chu-chim-vo-canh',
    'hop-nhat-hinh-tron',
    'lat-manh-ghep',
    'luyen-go-phim',
    'noi-hinh-giong-nhau',
    'nuicam3d',
    'xin-chao-nui-cam',
  ]
  for (const id of ma) expect(o.REPOS.get(id)?.ownerId).toBe('355348049')
  const r = o.REPOS.get('lat-manh-ghep')
  const token = await ky({ repository_id: r.repositoryId, repository_owner_id: r.ownerId })
  expect(await check(token, 'lat-manh-ghep', 'github')).toMatchObject({ ok: true })
  expect(await check(token, 'luyen-go-phim', 'github')).toMatchObject({
    status: 401,
    reason: 'repository',
  })
})

test('luyen-go-phim chỉ nâng được kênh github (Android) và windows, kênh khác 403', async () => {
  const g = o.REPOS.get('luyen-go-phim')
  const token = await ky({ repository_id: g.repositoryId, repository_owner_id: g.ownerId })
  expect(await check(token, 'luyen-go-phim', 'scoop')).toEqual({
    ok: false,
    status: 403,
    error: 'channel_not_allowed',
  })
  expect((await check(token, 'luyen-go-phim', 'github')).ok).toBe(true)
  expect((await check(token, 'luyen-go-phim', 'windows')).ok).toBe(true)
})
