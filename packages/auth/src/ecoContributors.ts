import { hasAtLeastRole } from '@tsumind/types';
import data from './eco-contributors.json';

/**
 * Phase TEAM (ADR-0008 mục 4): người đóng góp repo PUBLIC của hệ sinh thái, khoá theo ID SỐ GitHub.
 *
 * Nguồn: `eco-contributors.json` do `scripts/eco-contributors.js` sinh (bản chụp đã lọc bot/chủ dự án/tài khoản tự
 * động, workflow hằng tuần mở PR). Đối chiếu với `OAuthAccount.providerAccountId` của liên kết GitHub ĐÃ XÁC MINH
 * qua OAuth - KHÔNG BAO GIỜ đối chiếu theo login (`handle`): login đổi được, người khác chiếm lại được tên cũ và
 * sẽ thừa hưởng quyền bật hồ sơ của người đóng góp thật.
 *
 * MỘT nguồn điều kiện cho cả đường ghi (auth-service `profile/update`) lẫn đường đọc (content-service `/api/people`).
 */
type Contributor = { login: string; repos: string[] };
const CONTRIBUTORS: Readonly<Record<string, Contributor>> = (
  data as { contributors: Record<string, Contributor> }
).contributors;

const isGithubId = (v: unknown): v is string => typeof v === 'string' && /^[1-9]\d{0,19}$/.test(v);

/** Repo hệ sinh thái mà ID GitHub này đã đóng góp (rỗng nếu không phải người đóng góp). */
export function contributedRepos(githubId: string | null | undefined): string[] {
  if (!isGithubId(githubId) || !Object.prototype.hasOwnProperty.call(CONTRIBUTORS, githubId))
    return [];
  return [...(CONTRIBUTORS[githubId]?.repos ?? [])];
}

/**
 * ID GitHub (chuỗi số) của mọi người đóng góp - dùng cho truy vấn `providerAccountId: { in: ... }`. Lọc bằng CÙNG vị
 * từ `contributedRepos` với `profileEligible` để đường đọc và đường ghi không lệch nhau.
 */
export const ECO_CONTRIBUTOR_GITHUB_IDS: readonly string[] = Object.freeze(
  Object.keys(CONTRIBUTORS).filter((id) => contributedRepos(id).length > 0)
);

/**
 * Được BẬT/HIỆN hồ sơ công khai không: AUTHOR+ hoặc liên kết GitHub đã xác minh là người đóng góp.
 * `githubIds` = `providerAccountId` của các OAuthAccount `provider = 'github'` của tài khoản.
 */
export function profileEligible(
  role: string | null | undefined,
  githubIds: readonly string[]
): boolean {
  if (hasAtLeastRole(role, 'AUTHOR')) return true;
  return githubIds.some((id) => contributedRepos(id).length > 0);
}
