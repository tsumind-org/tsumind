import { ECOSYSTEM_APPS, appPath } from '@tsumind/ui';
import { isStoppedRelease } from './releasePlatform';
import type { ProjectWithReleases, ReleasePlatform } from './types';

/**
 * Nhật ký phát hành (`/changelog`, `feed.xml?type=release` - PG-11, TDD 7.7).
 *
 * Nguồn là `GET /api/releases` (bản đã công bố, kênh STABLE, gộp theo dự án) - cùng nguồn với khối tải
 * app ở trang chủ, nên không cần endpoint mới. Một PHIÊN BẢN của một app có thể có nhiều bản phát hành
 * (mỗi nền tảng một tệp); nhật ký gộp chúng thành MỘT mục, vì người đọc hỏi "bản 26.12 có gì mới", không
 * hỏi "tệp Windows của bản 26.12 có gì mới".
 *
 * Nền tảng đã DỪNG theo ADR-0009 bị bỏ (giống `/projects/[slug]`): nhật ký không dẫn người đọc tới bản
 * Linux/macOS đã ngừng; một phiên bản chỉ có nền tảng đã dừng thì không hiện.
 */
export type ChangelogEntry = {
  /** Neo trong trang, ổn định giữa các lần dựng: `<slug>-<phiên bản>` chỉ gồm [a-z0-9-]. */
  id: string;
  projectSlug: string;
  projectName: string;
  /** Trang `/apps/...` khi app có trong danh bạ hệ sinh thái, không thì `/projects/<slug>`. */
  href: string;
  version: string;
  /** ISO; null khi mọi bản của phiên bản thiếu ngày (dữ liệu cũ). */
  publishedAt: string | null;
  platforms: ReleasePlatform[];
  /** Ghi chú phát hành markdown (bản đầu tiên có ghi chú), chưa render. */
  notesMd: string;
  /** Có ít nhất một tệp, và MỌI tệp của phiên bản đều có chữ ký Ed25519 do máy chủ tạo. */
  signed: boolean;
};

/** Trần số mục: trang và feed đều vẽ hết, không phân trang. */
export const CHANGELOG_LIMIT = 100;

const ECO_PATHS = new Map(ECOSYSTEM_APPS.map((a) => [a.id, appPath(a)]));

export const appHref = (slug: string): string =>
  ECO_PATHS.get(slug) ?? `/projects/${encodeURIComponent(slug)}`;

export const entryAnchor = (slug: string, version: string): string =>
  `${slug}-${version}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const time = (iso: string | null): number => (iso ? Date.parse(iso) || 0 : 0);

/** Ngày RFC 822 cho RSS; ngày không đọc được ⇒ null (bỏ thẻ, không in "Invalid Date"). */
export const rssDate = (iso: string | null): string | null =>
  iso && !Number.isNaN(Date.parse(iso)) ? new Date(iso).toUTCString() : null;

export function buildChangelog(groups: ProjectWithReleases[]): ChangelogEntry[] {
  const out: ChangelogEntry[] = [];
  for (const { project, releases } of groups) {
    const byVersion = new Map<string, ChangelogEntry>();
    // Phiên bản có tệp tải về nào không: chỉ WEB/SOURCE (không tệp) thì không có gì để ký ⇒ không hiện "Đã ký".
    const hasFile = new Set<string>();
    for (const r of releases) {
      if (isStoppedRelease(r.platform, project.slug)) continue;
      let e = byVersion.get(r.version);
      if (!e) {
        e = {
          id: entryAnchor(project.slug, r.version),
          projectSlug: project.slug,
          projectName: project.name,
          href: appHref(project.slug),
          version: r.version,
          publishedAt: r.publishedAt ?? null,
          platforms: [],
          notesMd: '',
          signed: true,
        };
        byVersion.set(r.version, e);
      }
      if (!e.platforms.includes(r.platform)) e.platforms.push(r.platform);
      // Ngày của phiên bản = bản ĐẦU TIÊN ra mắt (nền tảng thêm sau không đẩy mục lên đầu nhật ký).
      const at = r.publishedAt ?? null;
      if (at && (!e.publishedAt || time(at) < time(e.publishedAt))) e.publishedAt = at;
      if (!e.notesMd && r.releaseNotesMd?.trim()) e.notesMd = r.releaseNotesMd.trim();
      // Bản WEB/SOURCE không có tệp nên không có chữ ký - không tính là "chưa ký".
      if (r.downloadPath) {
        hasFile.add(r.version);
        if (!(r.sha256 && r.signature)) e.signed = false;
      }
    }
    for (const e of byVersion.values()) {
      if (!hasFile.has(e.version)) e.signed = false;
      out.push(e);
    }
  }
  return xepNhatKy(out);
}

/** Mới nhất trước; cùng ngày thì theo tên app rồi phiên bản để thứ tự ổn định giữa các lần dựng. */
function xepNhatKy(list: ChangelogEntry[]): ChangelogEntry[] {
  const out = [...list].sort(
    (a, b) =>
      time(b.publishedAt) - time(a.publishedAt) ||
      a.projectName.localeCompare(b.projectName, 'vi') ||
      b.version.localeCompare(a.version, 'en', { numeric: true })
  );
  return out.slice(0, CHANGELOG_LIMIT);
}

/** Gộp nhật ký của máy chủ nội dung với mục suy từ bản kê phiên bản; trùng `id` thì giữ mục có ghi chú. */
export function gopNhatKy(chinh: ChangelogEntry[], them: ChangelogEntry[]): ChangelogEntry[] {
  const co = new Set(chinh.map((e) => e.id));
  return xepNhatKy([...chinh, ...them.filter((e) => !co.has(e.id))]);
}

/** App có ít nhất một mục - dùng cho chip lọc (không hiện chip dẫn tới danh sách rỗng). */
export function changelogApps(entries: ChangelogEntry[]): { slug: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const e of entries) if (!seen.has(e.projectSlug)) seen.set(e.projectSlug, e.projectName);
  return [...seen]
    .map(([slug, name]) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/** Văn bản thuần cho `<description>` của RSS: bỏ cú pháp markdown thường gặp, cắt 500 ký tự. */
export function notesPlain(md: string, max = 500): string {
  const s = md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|[-*+]|\d+\.|>)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}
