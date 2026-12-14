/**
 * Danh sách người đóng góp của một repo cho modal ECO-h: tệp tĩnh `public/nguoi-dong-gop/<owner>--<tên>.json` do
 * `scripts/eco-contributors.js` sinh, nạp LƯỜI khi bấm nhãn (không vào bundle). Avatar tự host theo ID số GitHub -
 * trình duyệt không gọi GitHub.
 *
 * Nằm ở frontend-main, KHÔNG ở `@tsumind/ui`: tệp chỉ có trong `public/` của app này, còn mọi đường dẫn tĩnh trong
 * `@tsumind/ui` bị `apps/id/test/sharedAssets.test.ts` coi là tài nguyên phải chép sang mọi app.
 */
export const ecoContributorsListUrl = (repo: string): string =>
  `/nguoi-dong-gop/${repo.replace('/', '--')}.json`;
export const ecoContributorAvatarUrl = (id: string): string => `/nguoi-dong-gop/a/${id}.webp`;

/** Một người trong tệp danh sách (khớp `listFiles()` của scripts/eco-contributors.js). */
export type EcoContributor = { id: string; login: string; contributions: number };
export type EcoContributorList = { repo: string; total: number; people: EcoContributor[] };

const LOGIN_RE = /^[A-Za-z0-9-]{1,39}$/;
const ID_RE = /^[1-9]\d{0,19}$/;

/** Chỉ nhận đúng hình dạng mong đợi - login đi vào href, ID vào đường ảnh. */
export function parseContributorList(raw: unknown): EcoContributor[] | null {
  if (!raw || typeof raw !== 'object') return null;
  const people = (raw as Partial<EcoContributorList>).people;
  if (!Array.isArray(people)) return null;
  return people.filter(
    (p): p is EcoContributor =>
      Boolean(p) &&
      typeof p.login === 'string' &&
      LOGIN_RE.test(p.login) &&
      typeof p.id === 'string' &&
      ID_RE.test(p.id) &&
      Number.isSafeInteger(p.contributions)
  );
}
