/**
 * Kho gói đọc-chỉ ở `tsumind.com/git/<kho>` (HD-0248): chuyển tiếp giao thức git tới nơi chứa thật.
 *
 * Chuyển tiếp chứ không chuyển hướng: git in "warning: redirecting to ..." ra stderr, và PowerShell 5.1 với
 * `$ErrorActionPreference = 'Stop'` coi dòng đó là lỗi nên `scoop bucket add` dừng giữa chừng (đo trên Windows thật,
 * 23/12/2026). Homebrew thì đọc chuyển hướng rồi tự đổi địa chỉ nguồn.
 *
 * Tiêu đề đi và về đều theo danh sách cho phép: cookie phiên của tsumind.com KHÔNG được sang GitHub, và cookie của
 * GitHub không được đặt lên tsumind.com.
 */
const NGUON = 'https://github.com/tsumind-org/'; // GHLINK-MAY: đích máy của git, không phải liên kết

const KHO = new Set(['scoop-bucket', 'homebrew-tap']);

export type YeuCauGit = { url: string; method: 'GET' | 'POST'; accept: string };

/** Chỉ hai lời gọi mà `git clone/fetch` cần; đường ghi (`git-receive-pack`) không tồn tại ở đây. */
export function yeuCauGit(
  method: string | undefined,
  kho: string,
  duong: string,
  service: unknown
): YeuCauGit | null {
  if (!KHO.has(kho)) return null;
  if (method === 'GET' && duong === 'info/refs' && service === 'git-upload-pack')
    return {
      url: `${NGUON}${kho}/info/refs?service=git-upload-pack`,
      method,
      accept: 'application/x-git-upload-pack-advertisement',
    };
  if (method === 'POST' && duong === 'git-upload-pack')
    return {
      url: `${NGUON}${kho}/git-upload-pack`,
      method,
      accept: 'application/x-git-upload-pack-result',
    };
  return null;
}

/** Tiêu đề gửi sang nơi chứa kho - chỉ những gì giao thức cần. */
export function tieuDeGit(
  goc: Record<string, string | string[] | undefined>,
  yc: YeuCauGit
): Record<string, string> {
  const ra: Record<string, string> = { accept: yc.accept, 'user-agent': 'git/tsumind' };
  if (yc.method === 'POST') ra['content-type'] = 'application/x-git-upload-pack-request';
  const phienBan = goc['git-protocol'];
  if (typeof phienBan === 'string' && /^version=[0-2]$/.test(phienBan))
    ra['git-protocol'] = phienBan;
  if (yc.method === 'POST' && goc['content-encoding'] === 'gzip') ra['content-encoding'] = 'gzip';
  return ra;
}
