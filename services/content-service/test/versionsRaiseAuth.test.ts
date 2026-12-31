// VR1 (HD-0065) - xác thực pipeline nâng `latest` bằng bí mật RIÊNG từng sản phẩm. Thuần hàm, không DB.
export {}
const { createHash } = require('crypto')
const a = require('../src/versionsRaiseAuth')

const sha = (x: string) => createHash('sha256').update(x).digest('hex')
const S_DISK = 'bi-mat-tsudisk-du-dai-0123456789abcdef'
const S_FILES = 'bi-mat-tsufiles-du-dai-0123456789abcdef'
const S_CHUNG = 'bi-mat-chung-cu-du-dai-0123456789abcdef'

const cfg = a.parseRaiseConfig(`tsudisk:${sha(S_DISK)}\ntsufiles:${sha(S_FILES)}:github,scoop`)

describe('parseRaiseConfig', () => {
  test('mục hợp lệ; tách bằng ; hoặc xuống dòng', () => {
    expect(cfg.errors).toEqual([])
    expect([...cfg.perProduct.keys()]).toEqual(['tsudisk', 'tsufiles'])
    expect(cfg.perProduct.get('tsudisk').channels).toBeNull()
    expect(cfg.perProduct.get('tsufiles').channels).toEqual(['github', 'scoop'])
  })

  test('mục sai bị bỏ, lỗi không chứa băm', () => {
    const h = sha('x')
    const c = a.parseRaiseConfig(
      `Hoa:${h}; tsuscan:${h.toUpperCase()}; tsuguard:${h}:; tsucwico:${h}:a:b; ok-sp:${h}`
    )
    // `Hoa` (mã sai) bị bỏ; ba mục mã đúng mà phần sau sai bị VÔ HIỆU (còn khoá, băm rỗng).
    expect([...c.perProduct.keys()]).toEqual(['tsuscan', 'tsuguard', 'tsucwico', 'ok-sp'])
    for (const sp of ['tsuscan', 'tsuguard', 'tsucwico'])
      expect(c.perProduct.get(sp).hash.length).toBe(0)
    expect(c.errors).toHaveLength(4)
    for (const e of c.errors) expect(e).not.toContain(h)
    for (const e of c.errors) expect(e).not.toContain(h.toUpperCase())
  })

  test('mã sản phẩm đúng nhưng băm/kênh sai ⇒ VÔ HIỆU sản phẩm', () => {
    const c = a.parseRaiseConfig(
      `tsudisk:${sha(S_DISK).toUpperCase()}; tsufiles:${sha(S_FILES)}:GitHub`
    )
    expect(c.errors).toHaveLength(2)
    for (const sp of ['tsudisk', 'tsufiles']) {
      expect(a.checkRaiseToken(c, sp, 'github', S_CHUNG)).toMatchObject({ status: 401 })
    }
    expect(a.checkRaiseToken(c, 'tsudisk', 'github', S_DISK)).toMatchObject({
      status: 401,
    })
    expect(a.checkRaiseToken(c, 'tsufiles', 'github', S_FILES)).toMatchObject({
      status: 401,
    })
  })

  test('khai trùng một sản phẩm ⇒ bỏ cả hai (fail closed)', () => {
    const c = a.parseRaiseConfig(
      `tsudisk:${sha(S_DISK)} tsudisk:${sha('khac-du-dai-0123456789abcdef0123')}`
    )
    expect(c.errors).toHaveLength(1)
    expect(a.checkRaiseToken(c, 'tsudisk', 'github', S_DISK)).toMatchObject({
      status: 401,
    })
  })
})

describe('checkRaiseToken', () => {
  test('bí mật đúng sản phẩm ⇒ đạt, actor theo sản phẩm', () => {
    expect(a.checkRaiseToken(cfg, 'tsudisk', 'winget', S_DISK)).toEqual({
      ok: true,
      actor: 'pipeline:tsudisk',
    })
  })

  test('bí mật sản phẩm A ở sản phẩm B ⇒ 401 (cả hai chiều)', () => {
    expect(a.checkRaiseToken(cfg, 'tsufiles', 'github', S_DISK)).toMatchObject({
      status: 401,
    })
    expect(a.checkRaiseToken(cfg, 'tsudisk', 'github', S_FILES)).toMatchObject({
      status: 401,
    })
    // Sản phẩm chưa có mục riêng: bí mật của sản phẩm khác cũng không khớp.
    expect(a.checkRaiseToken(cfg, 'tsuscan', 'github', S_DISK)).toMatchObject({
      status: 401,
    })
  })

  test('phạm vi kênh: ngoài danh sách ⇒ 403 channel_not_allowed', () => {
    expect(a.checkRaiseToken(cfg, 'tsufiles', 'scoop', S_FILES).ok).toBe(true)
    expect(a.checkRaiseToken(cfg, 'tsufiles', 'winget', S_FILES)).toEqual({
      ok: false,
      status: 403,
      error: 'channel_not_allowed',
    })
  })

  test('mã mới tmylink dùng chung mục của tsutmylink; khai mục riêng cho mã mới thì bị bỏ', () => {
    const c = a.parseRaiseConfig(
      `tsutmylink:${sha(S_DISK)}:github; tmylink:${sha(S_FILES)}; tsufiles:${sha(S_FILES)}`
    )
    expect(c.errors).toHaveLength(1)
    expect(c.errors[0]).toContain('tsutmylink')
    expect(a.checkRaiseToken(c, 'tmylink', 'github', S_DISK)).toEqual({
      ok: true,
      actor: 'pipeline:tmylink',
    })
    expect(a.checkRaiseToken(c, 'tsutmylink', 'github', S_DISK).ok).toBe(true)
    expect(a.checkRaiseToken(c, 'tmylink', 'scoop', S_DISK)).toMatchObject({ status: 403 })
    expect(a.checkRaiseToken(c, 'tmylink', 'github', S_FILES)).toMatchObject({ status: 401 })
    // Mã cũ bị vô hiệu ⇒ mã mới cũng không nâng được.
    const v = a.parseRaiseConfig(`tsutmylink:${sha(S_DISK)}; tsutmylink:${sha(S_DISK)}`)
    expect(a.checkRaiseToken(v, 'tmylink', 'github', S_DISK)).toMatchObject({ status: 401 })
  })

  test('bí mật chung đã gỡ: không nâng được sản phẩm nào, có hay không có mục riêng', () => {
    for (const sp of ['tsudisk', 'tsufiles', 'tsuscan'])
      expect(a.checkRaiseToken(cfg, sp, 'github', S_CHUNG)).toMatchObject({ status: 401 })
  })

  test('bí mật trình lên ngắn/dài/không phải chuỗi ⇒ 401', () => {
    for (const got of [undefined, '', 'ngan', 'x'.repeat(31), 'x'.repeat(513), 42]) {
      expect(a.checkRaiseToken(cfg, 'tsudisk', 'github', got)).toMatchObject({
        status: 401,
      })
    }
  })

  test('không cấu hình gì ⇒ 503', () => {
    const rong = a.parseRaiseConfig('')
    expect(a.checkRaiseToken(rong, 'tsudisk', 'github', S_DISK)).toMatchObject({ status: 503 })
  })
})
