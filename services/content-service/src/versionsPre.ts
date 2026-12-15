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
 * pre-release. Gọi ẩn danh nên có thể bị giới hạn lượt ⇒ không đạt (fail closed), pipeline thử lại.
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
  let d: {
    tag_name?: unknown
    draft?: unknown
    prerelease?: unknown
    published_at?: unknown
  } | null
  try {
    const res = await fetchImpl(api, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'content-service' },
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (res.status === 403 || res.status === 429) {
      return { ok: false, reason: `GitHub API hết lượt gọi (${res.status}) - thử lại sau 1 giờ` }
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
