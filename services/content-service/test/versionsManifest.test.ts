// INT1-a - bản kê phiên bản có chữ ký (tsumind-standards APP_INTEGRITY 2.1, 6).
//
// Bốn bất biến, cả bốn hỏng IM LẶNG nếu mất:
//  1. Chữ ký phủ ĐÚNG các byte phát ra - app kiểm `.sig` trên byte tải về; máy chủ mà
//     serialize lại (res.json) là mọi app bỏ bản kê, và không ai bị khoá khi cần khoá.
//  2. `expires_at` = `issued_at` + 7 ngày (trần của chuẩn); quá hạn app bỏ.
//  3. Chốt chặn theo kênh: URL tải 404 / không thấy phiên bản ⇒ 409 và KHÔNG nâng. Nâng sớm
//     là khoá người dùng mà không có bản để cập nhật - lỗi nặng nhất của chuẩn.
//  4. Không hạ `latest` (mở khoá lại bản cũ) và chỉ pipeline có token riêng hoặc ADMIN nâng.
export {}
process.env.NODE_ENV = 'test'
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
// VR1: bí mật RIÊNG từng sản phẩm (máy chủ giữ băm). Biến bí mật chung cũ vẫn đặt để chứng minh nó hết tác dụng.
const SECRET_APP = 'bi-mat-rieng-test-vm-app-du-dai-0123456789'
const SECRET_KHAC = 'bi-mat-rieng-test-vm-khac-du-dai-012345678'
const sha = (x: string) => require('crypto').createHash('sha256').update(x).digest('hex')
process.env.VERSIONS_RAISE_TOKENS = `test-vm-app:${sha(SECRET_APP)}; test-vm-khac:${sha(SECRET_KHAC)}:scoop`
process.env.VERSIONS_RAISE_TOKEN = 'token-nang-phien-ban-chung-du-dai-cho-test-0123'
// Tệp này gọi hai nhóm route nâng hơn 30 lượt trong một phút (trần mặc định).
process.env.RATE_LIMIT_VERSIONS_MAX = '200'
delete process.env.INTERNAL_API_TOKEN
delete process.env.VERSIONS_SIGNING_KEY

const request = require('supertest')
const { prisma } = require('@tsumind/db')
const { signIdentity } = require('@tsumind/identity-token')
const { app } = require('../src/index')
const v = require('../src/versionsManifest')
const pre = require('../src/versionsPre')
const oidc = require('../src/versionsRaiseOidc')

const P = 'test-vm-app'
const MEMBER = 'test-vm-member'
const TOKEN = { 'x-versions-token': SECRET_APP }
const LEGACY = { 'x-versions-token': process.env.VERSIONS_RAISE_TOKEN as string }
const TAG = 'https://github.com/tsumind-org/test-vm-app/releases/tag/v26.11.2601'
const LATEST = 'https://github.com/tsumind-org/test-vm-app/releases/latest'

type FakeRes = { status: number; headers: { get: (k: string) => string | null }; body: null }
const res = (status: number, location?: string): FakeRes => ({
  status,
  headers: { get: (k: string) => (k.toLowerCase() === 'location' ? (location ?? null) : null) },
  body: null,
})
/** fetch giả theo bảng URL → phản hồi; URL lạ ⇒ 404. */
const fakeFetch = (table: Record<string, FakeRes>) =>
  jest.fn(async (u: string) => table[u] ?? res(404))

const clean = async () => {
  await prisma.$transaction([
    prisma.$executeRawUnsafe(`SET LOCAL tsudev.allow_audit_purge = 'on'`),
    prisma.trustAuditLog.deleteMany({ where: { targetType: 'AppVersionChannel' } }),
  ])
  await prisma.appVersionChannel.deleteMany({ where: { product: { startsWith: 'test-vm-' } } })
  await prisma.appVersionHistory.deleteMany({ where: { product: { startsWith: 'test-vm-' } } })
  await prisma.appVersionPre.deleteMany({ where: { product: { startsWith: 'test-vm-' } } })
  await prisma.user.deleteMany({ where: { username: MEMBER } })
  v.invalidate()
}

const realFetch = global.fetch
beforeEach(clean)
afterEach(() => {
  global.fetch = realFetch
})
afterAll(async () => {
  await clean()
  await prisma.$disconnect()
})

describe('chữ ký tách + JWKS', () => {
  test('ký rồi kiểm được; sửa một byte ⇒ hỏng; JWKS có đúng kid', () => {
    const body = v.buildBody([{ product: P, channel: 'github', latest: '26.11.2601', url: TAG }], 1)
    const sig = v.signDetached(body)
    expect(sig).toMatch(/^[\w-]+\.\.[\w-]+$/)
    expect(v.verifyDetached(body, sig)).toBe(true)
    expect(v.verifyDetached(body.replace('2601', '2602'), sig)).toBe(false)
    const kid = JSON.parse(Buffer.from(sig.split('.')[0], 'base64url').toString()).kid
    expect(v.jwks().keys.map((k: { kid: string }) => k.kid)).toContain(kid)
  })

  test('bản kê tất định, expires_at = issued_at + 7 ngày', () => {
    const rows = [
      { product: 'b', channel: 'play', latest: '1.1.1', url: null },
      { product: 'a', channel: 'github', latest: '1.1.2', url: TAG },
    ]
    const a = v.buildBody(rows, 1000)
    expect(v.buildBody([...rows].reverse(), 1000)).toBe(a)
    const m = JSON.parse(a)
    expect(m.v).toBe(1)
    expect(m.expires_at - m.issued_at).toBe(7 * 24 * 3600)
    expect(Object.keys(m.products)).toEqual(['a', 'b'])
    expect(m.products.b.channels.play).toEqual({ latest: '1.1.1', recent: ['1.1.1'] })
  })
})

describe('verifyDownload (chốt chặn theo kênh)', () => {
  test('APK trò chơi ở game.tsumind.com: nhận tệp đúng số bản, từ chối số bản khác và tên miền con khác', async () => {
    const apk = 'https://game.tsumind.com/tai/tsumind-luyen-go-phim-1.1.1-arm64-v8a.apk'
    const f = fakeFetch({ [apk]: res(200) })
    expect(await v.verifyDownload(apk, '1.1.1', 'github', f)).toEqual({ ok: true, finalUrl: apk })
    expect((await v.verifyDownload(apk, '1.1.2', 'github', f)).ok).toBe(false)
    const la = apk.replace('game.', 'game2.')
    expect((await v.verifyDownload(la, '1.1.1', 'github', fakeFetch({ [la]: res(200) }))).ok).toBe(
      false
    )
  })

  test('releases/latest → tag đúng phiên bản → 200 ⇒ đạt', async () => {
    const f = fakeFetch({ [LATEST]: res(302, TAG), [TAG]: res(200) })
    expect(await v.verifyDownload(LATEST, '26.11.2601', 'github', f)).toEqual({
      ok: true,
      finalUrl: TAG,
    })
  })
  test('404 ⇒ không đạt', async () => {
    const r = await v.verifyDownload(TAG, '26.11.2601', 'github', fakeFetch({}))
    expect(r.ok).toBe(false)
  })
  test('200 nhưng URL không mang phiên bản (kênh github) ⇒ không đạt', async () => {
    const f = fakeFetch({
      [LATEST]: res(302, TAG.replace('2601', '2501')),
      [TAG.replace('2601', '2501')]: res(200),
    })
    const r = await v.verifyDownload(LATEST, '26.11.2601', 'github', f)
    expect(r.ok).toBe(false)
  })
  test('kênh cửa hàng: 200 là đủ', async () => {
    const play = 'https://play.google.com/store/apps/details?id=com.tsumind.x'
    expect(
      (await v.verifyDownload(play, '26.11.2601', 'play', fakeFetch({ [play]: res(200) }))).ok
    ).toBe(true)
  })
  test('http, host lạ, chuyển hướng sang host lạ ⇒ không đạt (chặn SSRF)', async () => {
    expect(
      (
        await v.verifyDownload(
          'http://github.com/x/v26.11.2601',
          '26.11.2601',
          'github',
          fakeFetch({})
        )
      ).ok
    ).toBe(false)
    expect(
      (
        await v.verifyDownload(
          'https://169.254.169.254/v26.11.2601',
          '26.11.2601',
          'github',
          fakeFetch({})
        )
      ).ok
    ).toBe(false)
    const f = fakeFetch({ [TAG]: res(302, 'https://evil.example/v26.11.2601') })
    expect((await v.verifyDownload(TAG, '26.11.2601', 'github', f)).ok).toBe(false)
  })
  test('phiên bản phải đứng riêng trong URL', () => {
    expect(v.urlHasVersion('https://x/tsucwico_26.11.2601_windows-x64.exe', '26.11.2601')).toBe(
      true
    )
    expect(v.urlHasVersion('https://x/v126.11.26011', '26.11.2601')).toBe(false)
  })
})

describe('recent (APP_INTEGRITY 2.6, phiếu HD9B)', () => {
  const row = { product: 'a', channel: 'github', latest: '26.12.1501', url: TAG }
  const h = (...vs: string[]) => vs.map((version) => ({ product: 'a', channel: 'github', version }))

  test('giảm dần, không trùng, recent[0] == latest, bỏ bản > latest và kênh khác, tối đa 10', () => {
    const m = JSON.parse(
      v.buildBody([row], 1, [
        ...h('26.11.2501', '26.12.1501', '26.12.0101', '26.12.0101', '27.1.101'),
        { product: 'a', channel: 'play', version: '26.12.0501' },
      ])
    )
    expect(m.products.a.channels.github.recent).toEqual(['26.12.1501', '26.12.0101', '26.11.2501'])
    const many = Array.from({ length: 15 }, (_, i) => `26.10.${i + 1}01`)
    expect(v.recentOf('26.12.1501', many)).toHaveLength(10)
    expect(v.recentOf('26.12.1501', many)[0]).toBe('26.12.1501')
  })

  test('lịch sử thiếu latest ⇒ latest vẫn đứng đầu; bằng nhau về số chỉ giữ chuỗi latest', () => {
    expect(v.recentOf('26.12.1501', ['26.12.0101'])).toEqual(['26.12.1501', '26.12.0101'])
    expect(v.recentOf('26.12.0101', ['26.12.101', '26.11.2501'])).toEqual([
      '26.12.0101',
      '26.11.2501',
    ])
  })

  test('kiemBanKe: bản kê dựng ra luôn đạt; vi phạm từng ràng buộc ⇒ có lỗi', () => {
    expect(v.kiemBanKe(JSON.parse(v.buildBody([row], 1, h('26.12.0101'))))).toEqual([])
    const ch = (c: Record<string, unknown>) => ({ products: { a: { channels: { github: c } } } })
    const L = '26.12.1501'
    expect(v.kiemBanKe(ch({ latest: L }))).toEqual([]) // thiếu recent: hợp lệ (app coi như vàng)
    expect(v.kiemBanKe(ch({ latest: L, recent: ['26.12.0101'] }))).not.toEqual([])
    expect(v.kiemBanKe(ch({ latest: L, recent: [L, L] }))).not.toEqual([])
    expect(v.kiemBanKe(ch({ latest: L, recent: [L, '26.12.0101', '26.12.0501'] }))).not.toEqual([])
    expect(v.kiemBanKe(ch({ latest: L, recent: [] }))).not.toEqual([])
    expect(v.kiemBanKe(ch({ latest: L, recent: [L, '26.12'] }))).not.toEqual([])
    const eleven = [L, ...Array.from({ length: 10 }, (_, i) => `26.10.${10 - i}01`)]
    expect(v.kiemBanKe(ch({ latest: L, recent: eleven }))).not.toEqual([])
  })

  test('kiemBanKe với platforms: latest kênh = nhỏ nhất; recent kênh ≤ latest kênh; recent nền tảng hợp lệ', () => {
    const ok = {
      latest: '26.11.2501',
      recent: ['26.11.2501'],
      platforms: {
        windows: { latest: '26.12.1501', recent: ['26.12.1501', '26.11.2501'] },
        macos: { latest: '26.11.2501', paused: true },
      },
    }
    const ch = (c: Record<string, unknown>) => ({ products: { a: { channels: { github: c } } } })
    expect(v.kiemBanKe(ch(ok))).toEqual([])
    expect(v.kiemBanKe(ch({ ...ok, latest: '26.12.1501', recent: ['26.12.1501'] }))).not.toEqual([])
    expect(
      v.kiemBanKe(
        ch({
          ...ok,
          platforms: { ...ok.platforms, windows: { latest: '26.12.1501', recent: ['26.11.2501'] } },
        })
      )
    ).not.toEqual([])
  })
})

describe('HD-0212: latest_pre (bản thử nghiệm)', () => {
  const PRE = '26.12.1301-beta.2'
  const repo = 'https://github.com/tsumind-org/test-vm-app'
  const tag = (x: string) => `${repo}/releases/tag/v${x}`
  const api = (x: string) =>
    `https://api.github.com/repos/tsumind-org/test-vm-app/releases/tags/v${x}`
  const release = (x: string, over: Record<string, unknown> = {}) => ({
    status: 200,
    json: async () => ({
      tag_name: `v${x}`,
      draft: false,
      prerelease: true,
      published_at: '2026-12-13T14:56:58Z',
      ...over,
    }),
  })
  const gh = (table: Record<string, unknown>) =>
    jest.fn(async (u: string) => table[u] ?? { status: 404, json: async () => ({}) })
  const raisePre = (
    body: Record<string, unknown>,
    { product = P, channel = 'github', headers = TOKEN as Record<string, string> } = {}
  ) => request(app).post(`/api/pipeline/versions/${product}/${channel}`).set(headers).send(body)

  test('so thứ tự: gốc trước, rồi N theo số', () => {
    expect(pre.comparePre('26.12.1301-beta.10', '26.12.1301-beta.9')).toBeGreaterThan(0)
    expect(pre.comparePre('26.12.1401-beta.1', '26.12.1301-beta.9')).toBeGreaterThan(0)
    expect(pre.comparePre(PRE, PRE)).toBe(0)
  })

  test('khuôn: N 1-999, không số 0 đầu, không hậu tố khác', () => {
    for (const ok of [PRE, '26.12.1301-beta.1', '26.12.1301-beta.999'])
      expect(v.PRE_VERSION_RE.test(ok)).toBe(true)
    for (const sai of [
      '26.12.1301',
      '26.12.1301-beta.0',
      '26.12.1301-beta.01',
      '26.12.1301-beta.1000',
      '26.12.1301-rc.1',
      `v${PRE}`,
      `${PRE}\n`,
    ])
      expect(v.PRE_VERSION_RE.test(sai)).toBe(false)
  })

  test('verifyPreRelease: chỉ Release đã xuất bản + pre-release của đúng thẻ; URL lạ không gọi mạng', async () => {
    const kiem = async (r: unknown) =>
      (await pre.verifyPreRelease(tag(PRE), PRE, gh({ [api(PRE)]: r }))).ok
    expect(await kiem(release(PRE))).toBe(true)
    expect(await kiem(release(PRE, { prerelease: false }))).toBe(false)
    expect(await kiem(release(PRE, { draft: true }))).toBe(false)
    expect(await kiem(release(PRE, { published_at: null }))).toBe(false)
    expect(await kiem(release(PRE, { tag_name: 'v26.12.1301-beta.1' }))).toBe(false)
    const loiMang = jest.fn(async () => {
      throw new TypeError('redirect mode is set to error')
    })
    expect((await pre.verifyPreRelease(tag(PRE), PRE, loiMang)).ok).toBe(false)
    const f = gh({})
    for (const url of [
      tag('26.12.1301-beta.1'),
      `${repo}/releases/latest`,
      `${tag(PRE)}?x=1`,
      `https://evil.example/a/b/releases/tag/v${PRE}`,
      `https://github.com/../b/releases/tag/v${PRE}`,
      `http://github.com/a/b/releases/tag/v${PRE}`,
    ])
      expect((await pre.verifyPreRelease(url, PRE, f)).ok).toBe(false)
    expect(f).not.toHaveBeenCalled()
  })

  describe('gọi GitHub API (XD-0089)', () => {
    const loi = (status: number, h: Record<string, string> = {}) =>
      jest.fn(async () => ({ status, headers: new Headers(h), json: async () => ({}) }))
    let warn: jest.SpyInstance
    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    })
    afterEach(() => {
      warn.mockRestore()
      delete process.env.GITHUB_READ_TOKEN
    })
    const tieuDe = (f: jest.Mock) =>
      (f.mock.calls[0]?.[1] as { headers: Record<string, string> }).headers

    test('có GITHUB_READ_TOKEN ⇒ gửi kèm và chặn chuyển hướng; không có ⇒ gọi ẩn danh như cũ', async () => {
      const f1 = gh({ [api(PRE)]: release(PRE) })
      expect((await pre.verifyPreRelease(tag(PRE), PRE, f1)).ok).toBe(true)
      expect(tieuDe(f1)).not.toHaveProperty('authorization')

      process.env.GITHUB_READ_TOKEN = ' token_doc_thu \n'
      const f2 = gh({ [api(PRE)]: release(PRE) })
      expect((await pre.verifyPreRelease(tag(PRE), PRE, f2)).ok).toBe(true)
      expect(tieuDe(f2).authorization).toBe('Bearer token_doc_thu')
      expect((f2.mock.calls[0] as unknown[])[1]).toMatchObject({ redirect: 'error' })
    })

    test('token dán hỏng ⇒ không gọi mạng, lý do chỉ nêu tên biến', async () => {
      for (const hong of [
        'ghx_GIATHU\ndef',
        'ghx_GIATHU\r\ndef',
        'ghx_GIATHU def',
        'ghx_GIATHU\u200bdef',
      ]) {
        process.env.GITHUB_READ_TOKEN = hong
        // Dựng Headers THẬT như fetch: chính bước này ném lỗi kèm nguyên giá trị header.
        const f = jest.fn(async (_u: string, o: { headers: Record<string, string> }) => {
          new Headers(o.headers)
          return release(PRE)
        })
        const kq = await pre.verifyPreRelease(tag(PRE), PRE, f)
        expect(kq.ok).toBe(false)
        expect(kq.reason).toContain('GITHUB_READ_TOKEN')
        expect(JSON.stringify([kq, warn.mock.calls])).not.toContain('GIATHU')
        expect(f).not.toHaveBeenCalled()
      }
    })

    test('403/429/401 luôn KHÔNG đạt; phân biệt hết lượt với bị chặn; không lộ token', async () => {
      process.env.GITHUB_READ_TOKEN = 'token_doc_thu'
      const het = {
        'x-ratelimit-remaining': '0',
        'x-ratelimit-limit': '60',
        'x-ratelimit-reset': '1798021194',
      }
      const kq = []
      for (const f of [
        loi(403, het),
        loi(429, het),
        loi(403, { 'x-ratelimit-remaining': '58' }),
        loi(403),
        loi(401),
      ])
        kq.push(await pre.verifyPreRelease(tag(PRE), PRE, f))
      expect(kq.map((k) => k.ok)).toEqual([false, false, false, false, false])
      expect(kq[0].reason).toContain('hết lượt gọi (403, trần 60/giờ)')
      expect(kq[1].reason).toContain('hết lượt gọi (429')
      expect(kq[2].reason).toContain('từ chối (403)')
      expect(kq[3].reason).toContain('từ chối (403)')
      expect(kq[4].reason).toContain('GITHUB_READ_TOKEN')
      expect(warn).toHaveBeenCalledTimes(4)
      expect(JSON.stringify([kq, warn.mock.calls])).not.toContain('token_doc_thu')
    })
  })

  test('bản kê: latest_pre cạnh latest, không vào recent; chỉ có bản thử ⇒ không có latest; vẫn tất định', () => {
    const rows = [{ product: 'b', channel: 'github', latest: '26.12.1402', url: TAG }]
    const pres = [
      { product: 'b', channel: 'github', latest: PRE, url: tag(PRE) },
      { product: 'a', channel: 'github', latest: PRE, url: tag(PRE) },
    ]
    const body = v.buildBody(rows, 1, [], pres)
    expect(v.buildBody(rows, 1, [], [...pres].reverse())).toBe(body)
    const m = JSON.parse(body)
    expect(Object.keys(m.products)).toEqual(['a', 'b'])
    expect(m.products.b.channels.github).toEqual({
      latest: '26.12.1402',
      recent: ['26.12.1402'],
      url: TAG,
      latest_pre: PRE,
      url_pre: tag(PRE),
    })
    expect(m.products.a.channels.github).toEqual({ latest_pre: PRE, url_pre: tag(PRE) })
    expect(v.kiemBanKe(m)).toEqual([])
    // Không có bản thử nào ⇒ byte y như trước HD-0212.
    const cu = [
      { product: 'b', channel: 'scoop', latest: '26.12.0101', url: 'https://x/s' },
      { product: 'b', channel: 'github', latest: '26.12.1402', url: 'https://x/g' },
      { product: 'a', channel: 'web', latest: '1.1.1', url: null },
    ]
    expect(
      v.buildBody(cu, 1, [{ product: 'b', channel: 'github', version: '26.12.0101' }], [])
    ).toBe(
      '{"v":1,"issued_at":1,"expires_at":604801,"products":{' +
        '"a":{"channels":{"web":{"latest":"1.1.1","recent":["1.1.1"]}}},' +
        '"b":{"channels":{"github":{"latest":"26.12.1402","recent":["26.12.1402","26.12.0101"],"url":"https://x/g"},' +
        '"scoop":{"latest":"26.12.0101","recent":["26.12.0101"],"url":"https://x/s"}}}}}'
    )
    // Mã trùng tên thuộc tính Object.prototype không được làm hỏng cả bản kê.
    const la = { product: 'constructor', channel: 'constructor', latest: PRE, url: tag(PRE) }
    expect(JSON.parse(v.buildBody([{ ...la, latest: '1.1.1' }], 1, [], [la])).products).toEqual(
      JSON.parse(
        `{"constructor":{"channels":{"constructor":{"latest":"1.1.1","recent":["1.1.1"],"url":"${tag(PRE)}","latest_pre":"${PRE}","url_pre":"${tag(PRE)}"}}}}`
      )
    )
    const ch = (c: Record<string, unknown>) => ({ products: { a: { channels: { github: c } } } })
    expect(v.kiemBanKe(ch({ latest_pre: '26.12.1301', url_pre: TAG }))).not.toEqual([])
    expect(v.kiemBanKe(ch({ latest_pre: PRE }))).not.toEqual([])
    expect(v.kiemBanKe(ch({ latest_pre: PRE, url_pre: TAG, recent: ['1.1.1'] }))).not.toEqual([])
    expect(v.kiemBanKe(ch({}))).not.toEqual([])
  })

  test('API: nâng ⇒ có trong bản kê đã ký + nhật ký; không hạ; latest chính thức không bị chạm', async () => {
    global.fetch = gh({ [api(PRE)]: release(PRE) }) as never
    const r = await raisePre({ latest_pre: PRE, url: tag(PRE) })
    expect(r.status).toBe(200)
    expect(r.body.data).toMatchObject({ latest: PRE, raisedBy: `pipeline:${P}` })
    const body = await request(app).get('/.well-known/tsudev/versions.json')
    const sig = await request(app).get('/.well-known/tsudev/versions.json.sig')
    expect(v.verifyDetached(body.text, sig.text)).toBe(true)
    expect(JSON.parse(body.text).products[P].channels.github).toEqual({
      latest_pre: PRE,
      url_pre: tag(PRE),
    })
    const log = await prisma.trustAuditLog.findFirst({ where: { targetId: `${P}/github` } })
    expect(log).toMatchObject({ action: 'versions.raise_pre' })
    expect(await prisma.appVersionChannel.count({ where: { product: P } })).toBe(0)

    const ha = await raisePre({
      latest_pre: '26.12.1301-beta.1',
      url: tag('26.12.1301-beta.1'),
    })
    expect(ha.status).toBe(409)
    expect(ha.body).toMatchObject({ error: 'version_not_newer', current: PRE })
  })

  test('API: hai lượt đua nhau - beta.1 ghi sau beta.2 ⇒ 409, không hạ', async () => {
    const B1 = '26.12.1301-beta.1'
    // Trong lúc máy chủ hỏi GitHub về beta.1 thì beta.2 đã được ghi.
    global.fetch = jest.fn(async () => {
      const row = { latest: PRE, url: tag(PRE), verifiedAt: new Date(), raisedBy: 'x' }
      await prisma.appVersionPre.create({ data: { product: P, channel: 'github', ...row } })
      return release(B1)
    }) as never
    const r = await raisePre({ latest_pre: B1, url: tag(B1) })
    expect([r.status, r.body.error, r.body.current]).toEqual([409, 'version_not_newer', PRE])
    expect(await prisma.appVersionPre.findFirst({ where: { product: P } })).toMatchObject({
      latest: PRE,
    })
  })

  test('API: nâng latest sau latest_pre ⇒ cả hai còn; đường ADMIN cũng qua cổng quyền', async () => {
    global.fetch = jest.fn(async (u: string) => (u === TAG ? res(200) : release(PRE))) as never
    expect((await raisePre({ latest_pre: PRE, url: tag(PRE) })).status).toBe(200)
    expect((await raisePre({ latest: '26.11.2601', url: TAG })).status).toBe(200)
    const body = await request(app).get('/.well-known/tsudev/versions.json')
    expect(JSON.parse(body.text).products[P].channels.github).toMatchObject({
      latest: '26.11.2601',
      latest_pre: PRE,
    })

    const admin = (h: Record<string, string>) =>
      request(app)
        .post(`/api/admin/versions/${P}/github`)
        .set(h)
        .send({ latest_pre: '26.12.1301-beta.3', url: tag('26.12.1301-beta.3') })
    expect((await admin({})).status).toBe(401)
    await prisma.user.create({
      data: { username: MEMBER, email: `${MEMBER}@tsumind.local`, role: 'MEMBER' },
    })
    const jwt = await signIdentity({ sub: MEMBER }, process.env.INTERNAL_IDENTITY_SECRET)
    expect((await admin({ Authorization: `Bearer ${jwt}` })).status).toBe(403)
  })

  test('API: Release không phải pre-release ⇒ 409, không ghi; thân/kênh sai 400; quyền như latest', async () => {
    global.fetch = gh({ [api(PRE)]: release(PRE, { prerelease: false }) }) as never
    const ok = { latest_pre: PRE, url: tag(PRE) }
    const r = await raisePre(ok)
    expect([r.status, r.body.error]).toEqual([409, 'download_unverified'])
    const loi = async (b: Record<string, unknown>) => (await raisePre(b)).body.error
    expect(await loi({ ...ok, latest: '26.12.1301' })).toBe('ambiguous_version')
    expect(await loi({ ...ok, latest_pre: '26.12.1301' })).toBe('invalid_latest_pre')
    expect(await loi({ ...ok, latest_pre: null })).toBe('invalid_latest_pre')
    expect(await loi({ latest_pre: PRE })).toBe('url_required')
    expect((await raisePre(ok, { channel: 'scoop' })).body.error).toBe('pre_channel_unsupported')
    const khac = { 'x-versions-token': SECRET_KHAC }
    expect((await raisePre(ok, { headers: khac })).status).toBe(401)
    expect((await raisePre(ok, { product: 'test-vm-khac', headers: khac })).status).toBe(403)
    expect(await prisma.appVersionPre.count({ where: { product: P } })).toBe(0)
  })
})

describe('POST /api/admin/versions/:product/:channel + GET bản kê', () => {
  // Có `x-versions-token` ⇒ đường pipeline (/api/pipeline - CP4 gỡ /api/internal/versions); không có ⇒ đường ADMIN (/api/admin).
  const raise = (body: Record<string, unknown>, headers: Record<string, string> = TOKEN) =>
    request(app)
      .post(`/api/${'x-versions-token' in headers ? 'pipeline' : 'admin'}/versions/${P}/github`)
      .set(headers)
      .send(body)

  test('pipeline nâng ⇒ bản kê có kênh mới, chữ ký kiểm được trên byte tải về, có nhật ký', async () => {
    global.fetch = fakeFetch({ [LATEST]: res(302, TAG), [TAG]: res(200) }) as never
    const r = await raise({ latest: '26.11.2601', url: LATEST })
    expect(r.status).toBe(200)
    expect(r.body.data).toMatchObject({ latest: '26.11.2601', raisedBy: 'pipeline:test-vm-app' })

    const body = await request(app).get('/.well-known/tsudev/versions.json')
    const sig = await request(app).get('/.well-known/tsudev/versions.json.sig')
    expect(body.status).toBe(200)
    expect(body.headers['cache-control']).toBe('public, max-age=300')
    expect(v.verifyDetached(body.text, sig.text)).toBe(true)
    const m = JSON.parse(body.text)
    expect(m.products[P].channels.github).toEqual({
      latest: '26.11.2601',
      recent: ['26.11.2601'],
      url: LATEST,
    })
    expect(m.expires_at - m.issued_at).toBe(7 * 24 * 3600)

    const log = await prisma.trustAuditLog.findFirst({ where: { targetId: `${P}/github` } })
    expect(log?.note).toMatch(/^chưa có -> 26\.11\.2601 \| url: .+ \| ip: /)
  })

  test('nâng hai lần ⇒ recent hai mục giảm dần (đếm số bản chậm cho huy hiệu đỏ)', async () => {
    const TAG2 = TAG.replace('2601', '2701')
    global.fetch = fakeFetch({ [TAG]: res(200), [TAG2]: res(200) }) as never
    expect((await raise({ latest: '26.11.2601', url: TAG })).status).toBe(200)
    expect((await raise({ latest: '26.11.2701', url: TAG2 })).status).toBe(200)
    const body = await request(app).get('/.well-known/tsudev/versions.json')
    const g = JSON.parse(body.text).products[P].channels.github
    expect(g).toEqual({ latest: '26.11.2701', recent: ['26.11.2701', '26.11.2601'], url: TAG2 })
    expect(await prisma.appVersionHistory.count({ where: { product: P } })).toBe(2)
  })

  test('URL tải 404 ⇒ 409 download_unverified, KHÔNG nâng', async () => {
    global.fetch = fakeFetch({}) as never
    const r = await raise({ latest: '26.11.2601', url: TAG })
    expect(r.status).toBe(409)
    expect(r.body.error).toBe('download_unverified')
    expect(await prisma.appVersionChannel.count({ where: { product: P } })).toBe(0)
    expect(await prisma.appVersionHistory.count({ where: { product: P } })).toBe(0)
  })

  test('không hạ phiên bản ⇒ 409 version_not_newer', async () => {
    await prisma.appVersionChannel.create({
      data: {
        product: P,
        channel: 'github',
        latest: '26.11.2601',
        url: TAG,
        verifiedAt: new Date(),
        raisedBy: 'pipeline',
      },
    })
    const r = await raise({ latest: '26.11.2501', url: TAG })
    expect(r.status).toBe(409)
    expect(r.body.error).toBe('version_not_newer')
  })

  test('VR1: bí mật sản phẩm khác 401; bí mật chung đã gỡ cũng 401', async () => {
    global.fetch = fakeFetch({ [TAG]: res(200) }) as never
    const body = { latest: '26.11.2601', url: TAG }
    expect((await raise(body, { 'x-versions-token': SECRET_KHAC })).status).toBe(401)
    expect((await raise(body, LEGACY)).status).toBe(401)
    expect(await prisma.appVersionChannel.count({ where: { product: P } })).toBe(0)
  })

  test('VR1 OIDC: route riêng, chỉ nhận x-versions-oidc; đạt thì nâng và ghi số lượt chạy', async () => {
    global.fetch = fakeFetch({ [TAG]: res(200) }) as never
    const gui = (headers: Record<string, string>) =>
      request(app)
        .post(`/api/pipeline/versions-oidc/${P}/github`)
        .set(headers)
        .send({ latest: '26.11.2601', url: TAG })
    // Bí mật dài hạn đúng của sản phẩm không mở được cổng OIDC.
    expect((await gui(TOKEN)).status).toBe(401)
    expect((await gui({ 'x-versions-oidc': 'a.b.c' })).status).toBe(401)
    expect(await prisma.appVersionChannel.count({ where: { product: P } })).toBe(0)

    const name = `pipeline:${P} (oidc run 9)`
    const spy = jest
      .spyOn(oidc, 'checkRaiseOidc')
      .mockResolvedValue({ ok: true, id: `pipeline:${P}`, name })
    const r = await gui({ 'x-versions-oidc': 'token' })
    expect(spy.mock.calls[0]?.slice(1)).toEqual([P, 'github', 'token'])
    spy.mockRestore()
    expect(r.status).toBe(200)
    const log = await prisma.trustAuditLog.findFirst({ where: { targetId: `${P}/github` } })
    expect(log).toMatchObject({ actorId: `pipeline:${P}`, actorName: name })
  })

  test('VR1: bí mật giới hạn kênh ⇒ kênh ngoài danh sách 403 channel_not_allowed', async () => {
    global.fetch = fakeFetch({ [TAG]: res(200) }) as never
    const r = await request(app)
      .post('/api/pipeline/versions/test-vm-khac/github')
      .set({ 'x-versions-token': SECRET_KHAC })
      .send({ latest: '26.11.2601', url: TAG })
    expect(r.status).toBe(403)
    expect(r.body.error).toBe('channel_not_allowed')
  })

  test('VR1: sản phẩm chưa có bí mật riêng ⇒ bí mật chung cũ 401, không ghi gì', async () => {
    global.fetch = fakeFetch({ [TAG]: res(200) }) as never
    const r = await request(app)
      .post('/api/pipeline/versions/test-vm-cu/github')
      .set(LEGACY)
      .send({ latest: '26.11.2601', url: TAG })
    expect(r.status).toBe(401)
    expect(await prisma.appVersionChannel.count({ where: { product: 'test-vm-cu' } })).toBe(0)
  })

  test('token sai 401; không danh tính 401; MEMBER 403; latest bản thử 400', async () => {
    expect(
      (await raise({ latest: '26.11.2601', url: TAG }, { 'x-versions-token': 'sai' })).status
    ).toBe(401)
    expect((await raise({ latest: '26.11.2601', url: TAG }, {})).status).toBe(401)
    await prisma.user.create({
      data: { username: MEMBER, email: `${MEMBER}@tsumind.local`, role: 'MEMBER' },
    })
    const bearer = `Bearer ${await signIdentity({ sub: MEMBER }, process.env.INTERNAL_IDENTITY_SECRET)}`
    expect(
      (await raise({ latest: '26.11.2601', url: TAG }, { Authorization: bearer })).status
    ).toBe(403)
    expect((await raise({ latest: '26.11.2601-beta.1', url: TAG })).body.error).toBe(
      'invalid_latest'
    )
  })

  test('LG3: tài khoản bị tạm khoá gọi đường ghi ⇒ 403 account_suspended (cổng chung @tsumind/auth)', async () => {
    await prisma.user.create({
      data: {
        username: MEMBER,
        email: `${MEMBER}@tsumind.local`,
        role: 'MEMBER',
        suspendedAt: new Date(),
      },
    })
    const bearer = `Bearer ${await signIdentity({ sub: MEMBER }, process.env.INTERNAL_IDENTITY_SECRET)}`
    const r = await raise({ latest: '26.11.2601', url: TAG }, { Authorization: bearer })
    expect(r.status).toBe(403)
    expect(r.body.code).toBe('account_suspended')
    // Đường đọc công khai vẫn chạy với danh tính bị tạm khoá.
    const read = await request(app).get('/api/projects').set('Authorization', bearer)
    expect(read.status).toBe(200)
  })

  test('JWKS bản kê công khai', async () => {
    const r = await request(app).get('/.well-known/tsudev/versions-jwks.json')
    expect(r.status).toBe(200)
    expect(r.body.keys[0]).toMatchObject({ kty: 'OKP', crv: 'Ed25519', alg: 'EdDSA' })
  })
})
