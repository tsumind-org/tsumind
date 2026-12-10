// Bộ lọc của `/release-security` neo trên URL (DATA_TABLE.md mục 8.1). Giá trị lạ trong liên kết bị bỏ:
// máy chủ trả 400 cho `state`/`platform` không hợp lệ, và một liên kết gõ sai không được làm hỏng cả trang.

export const PLATFORMS = ['ANDROID', 'WINDOWS', 'MACOS', 'LINUX', 'WEB', 'SOURCE'] as const;

export type ReleaseFilter = { state: string; platform: string };

type Query = Record<string, string | string[] | undefined>;

export function releaseFilterFromQuery(query: Query, states: readonly string[]): ReleaseFilter {
  const pick = (v: string | string[] | undefined, allowed: readonly string[]) =>
    typeof v === 'string' && allowed.includes(v) ? v : '';
  return { state: pick(query.state, states), platform: pick(query.platform, PLATFORMS) };
}
