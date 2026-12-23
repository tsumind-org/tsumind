// HD-0212 (APP_INTEGRITY 2.1.4): nhánh bản THỬ NGHIỆM của bản kê phiên bản (`latest_pre`, `url_pre`).
import { compareCore, PRE_VERSION_RE, type VerifyOutcome } from './versionsManifest'

/**
 * Kênh nhận `latest_pre`. Chỉ `github`: bằng chứng duy nhất máy chủ đo được là Release pre-release trên GitHub,
 * nó không nói gì về việc Scoop/winget/Play đã có bản đó - nâng ở đó là khoá người dùng khi chưa có bản để tải.
 */
export const PRE_CHANNELS: ReadonlySet<string> = new Set(['github'])

const TIMEOUT_MS = 10_000

/** So hai bản thử đúng `PRE_VERSION_RE`: gốc `YY.M.DDNN` trước, rồi `N` theo SỐ (`beta.10` > `beta.9`). */
export function comparePre(a: string, b: string): number {
  const [coreA = '', nA = '0'] = a.split('-beta.')
  const [coreB = '', nB = '0'] = b.split('-beta.')
  return compareCore(coreA, coreB) || Number(nA) - Number(nB)
}

/** `https://github.com/<chủ>/<repo>/releases/tag/v<bản thử>` - dạng URL DUY NHẤT nhận cho `latest_pre`. */
const TAG_URL_RE =
  /^https:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9_][A-Za-z0-9._-]{0,99})\/releases\/tag\/v([0-9.]+-beta\.[0-9]+)$/

/**
 * Chốt chặn của `latest_pre`: Release `v<bản>` có thật, ĐÃ xuất bản và đánh dấu pre-release.
 *
 * Phải hỏi GitHub API: trang `releases/tag/<thẻ>` trả 200 cả khi thẻ chưa có Release, và không cho biết cờ
 * pre-release. Hết lượt gọi ⇒ không đạt (fail closed), pipeline thử lại.
 *
 * `GITHUB_READ_TOKEN` (tuỳ chọn, XD-0089): gọi ẩn danh chỉ có 60 lượt/giờ tính theo IP, mà IP ra của Render dùng chung
 * nên hạn mức có thể cạn vì người khác. Có token thì tính theo tài khoản (5000 lượt/giờ). Chỉ cần quyền đọc dữ liệu CÔNG KHAI.
 * Token chỉ đi tới host hằng số ở dưới, `redirect: 'error'` chặn việc bị chuyển sang host khác.
 */
export async function verifyPreRelease(
  url: string,
  latestPre: string,
  fetchImpl: typeof fetch = fetch
): Promise<VerifyOutcome> {
  const m = TAG_URL_RE.exec(url)
  if (!m || m[3] !== latestPre || !PRE_VERSION_RE.test(latestPre)) {
    return { ok: false, reason: `URL phải là trang releases/tag/v${latestPre} trên github.com` }
  }
  // Chặn SSRF và đổi đường dẫn: host hằng số, chủ/repo/thẻ đã khớp khuôn (không `/`, không bắt đầu bằng `.`), và
  // mỗi đoạn còn được mã hoá riêng - nới khuôn ở trên cũng không thoát được khỏi đoạn của nó.
  const [chu, repo, the] = [m[1], m[2], `v${m[3]}`].map((x) => encodeURIComponent(x ?? ''))
  const api = `https://api.github.com/repos/${chu}/${repo}/releases/tags/${the}`
  const token = (process.env.GITHUB_READ_TOKEN || '').trim()
  // Token dán hỏng (xuống dòng ở giữa...) làm fetch ném lỗi CHÉP NGUYÊN giá trị header, mà lý do trả về nằm trong log CI công khai.
  if (token && !/^[A-Za-z0-9_]+$/.test(token)) {
    return { ok: false, reason: 'GITHUB_READ_TOKEN ở máy chủ sai định dạng - dán lại token' }
  }
  let d: {
    tag_name?: unknown
    draft?: unknown
    prerelease?: unknown
    published_at?: unknown
  } | null
  try {
    const res = await fetchImpl(api, {
      headers: {
        accept: 'application/vnd.github+json',
        'user-agent': 'content-service',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (res.status === 403 || res.status === 429) {
      // Phân biệt HẾT LƯỢT với BỊ CHẶN: 403 mà còn lượt thì chờ bao lâu cũng vậy. Log không mang token.
      const con = res.headers.get('x-ratelimit-remaining')
      const tran = res.headers.get('x-ratelimit-limit')
      const moLai = Number(res.headers.get('x-ratelimit-reset'))
      const luc = moLai > 0 && moLai < 1e11 ? new Date(moLai * 1000).toISOString() : 'không rõ'
      console.warn(
        `[versions] GitHub API ${res.status}: còn ${con ?? '?'}/${tran ?? '?'} lượt, mở lại ${luc}, token ${token ? 'có' : 'không'}`
      )
      return {
        ok: false,
        reason:
          con === '0'
            ? `GitHub API hết lượt gọi (${res.status}, trần ${tran ?? '?'}/giờ) - mở lại lúc ${luc}`
            : `GitHub API từ chối (${res.status}) dù chưa thấy hết lượt - thử lại sau`,
      }
    }
    if (res.status === 401) {
      return {
        ok: false,
        reason: 'GitHub API từ chối token của máy chủ (401) - GITHUB_READ_TOKEN hết hạn hoặc sai',
      }
    }
    if (res.status !== 200) return { ok: false, reason: `GitHub API trả ${res.status}` }
    d = (await res.json()) as typeof d
  } catch (e) {
    return {
      ok: false,
      reason: `Không gọi được GitHub API: ${e instanceof Error ? e.message : e}`,
    }
  }
  if (d?.tag_name !== `v${latestPre}`) return { ok: false, reason: 'Release không đúng thẻ' }
  if (d.draft !== false || !d.published_at) return { ok: false, reason: 'Release chưa xuất bản' }
  if (d.prerelease !== true) return { ok: false, reason: 'Release không đánh dấu pre-release' }
  return { ok: true, finalUrl: url }
}
