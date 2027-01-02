import { readFileSync } from 'fs';
import { join } from 'path';
import {
  appHref,
  buildChangelog,
  changelogApps,
  entryAnchor,
  gopNhatKy,
  notesPlain,
  rssDate,
} from '../lib/changelog';
import type { Project, ProjectRelease, ProjectWithReleases } from '../lib/types';

// `@tsumind/ui` gốc kéo TSX; lib/changelog chỉ cần danh bạ + chính sách ADR-0009 (như releasePlatform.test).
jest.mock('@tsumind/ui', () => jest.requireActual('../../../packages/ui/src/lib/ecosystem'));

// UX3-c c6: PG-11 `/changelog` + `feed.xml?type=release` (TDD 7.7, F-18).
// jest của frontend-main không dựng TSX ⇒ phần trang canh bằng quét nguồn.
const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

const project = (slug: string, name: string): Project =>
  ({ id: slug, slug, name, summary: '', kind: 'APP', status: 'ACTIVE' }) as Project;

const rel = (
  id: string,
  version: string,
  platform: ProjectRelease['platform'],
  publishedAt: string | null,
  extra: Partial<ProjectRelease> = {}
): ProjectRelease => ({
  id,
  version,
  channel: 'STABLE',
  platform,
  publishedAt,
  downloadPath: `/api/releases/x/${id}`,
  sha256: 'a'.repeat(64),
  signature: 'sig',
  ...extra,
});

const DATA: ProjectWithReleases[] = [
  {
    project: project('disk', 'TsuDisk'),
    releases: [
      rel('d2w', '26.12.2', 'WINDOWS', '2026-12-10T00:00:00Z', {
        releaseNotesMd: '## Mới\n- Sửa lỗi',
      }),
      rel('d2a', '26.12.2', 'ANDROID', '2026-12-12T00:00:00Z'),
      // Linux đã DỪNG theo ADR-0009 ⇒ không hiện; phiên bản chỉ có Linux thì bỏ cả mục.
      rel('d2l', '26.12.2', 'LINUX', '2026-12-09T00:00:00Z'),
      rel('d0l', '26.11.0', 'LINUX', '2026-11-01T00:00:00Z'),
      rel('d1w', '26.12.1', 'WINDOWS', '2026-12-01T00:00:00Z', { signature: null }),
    ],
  },
  {
    project: project('khong-trong-danh-ba', 'Dự án lẻ'),
    releases: [
      rel('x1', '1.0.0', 'WEB', '2026-12-11T00:00:00Z', {
        downloadPath: null,
        sha256: null,
        signature: null,
      }),
    ],
  },
];

describe('buildChangelog', () => {
  const out = buildChangelog(DATA);

  test('gộp theo phiên bản, mới nhất trước, bỏ nền tảng đã dừng', () => {
    expect(out.map((e) => `${e.projectSlug}@${e.version}`)).toEqual([
      'khong-trong-danh-ba@1.0.0',
      'disk@26.12.2',
      'disk@26.12.1',
    ]);
    expect(out[1]!.platforms).toEqual(['WINDOWS', 'ANDROID']);
  });

  test('ngày của phiên bản = bản ra mắt ĐẦU TIÊN (không tính nền tảng đã dừng)', () => {
    expect(out[1]!.publishedAt).toBe('2026-12-10T00:00:00Z');
  });

  test('ghi chú lấy bản đầu có ghi chú; chữ ký: thiếu ở một tệp ⇒ chưa ký; chỉ WEB/SOURCE ⇒ không nhãn', () => {
    expect(out[1]!.notesMd).toBe('## Mới\n- Sửa lỗi');
    expect(out[1]!.signed).toBe(true);
    expect(out[2]!.signed).toBe(false);
    // Chỉ WEB/SOURCE (không tệp) ⇒ không có gì để ký ⇒ không hiện "Đã ký".
    expect(out[0]!.signed).toBe(false);
  });

  test('href: app trong danh bạ ⇒ /apps/<id>, còn lại ⇒ /projects/<slug>', () => {
    expect(out[1]!.href).toBe('/apps/disk');
    expect(appHref('khong-trong-danh-ba')).toBe('/projects/khong-trong-danh-ba');
  });

  test('chip lọc chỉ gồm app có mục, theo tên', () => {
    expect(changelogApps(out)).toEqual([
      { slug: 'khong-trong-danh-ba', name: 'Dự án lẻ' },
      { slug: 'disk', name: 'TsuDisk' },
    ]);
  });

  test('dữ liệu rỗng ⇒ mảng rỗng', () => {
    expect(buildChangelog([])).toEqual([]);
  });
});

test('gopNhatKy: trùng bản thì giữ mục của máy chủ nội dung, phần còn lại chen đúng theo ngày', () => {
  const chinh = buildChangelog(DATA);
  const muc = (projectSlug: string, version: string, publishedAt: string) => ({
    ...chinh[1]!,
    id: entryAnchor(projectSlug, version),
    projectSlug,
    version,
    publishedAt,
    notesMd: '',
  });
  const out = gopNhatKy(chinh, [
    muc('disk', '26.12.2', '2026-12-31'),
    muc('files', '26.12.3101', '2026-12-31'),
  ]);
  expect(out.map((e) => e.id)).toEqual([
    'files-26-12-3101',
    'khong-trong-danh-ba-1-0-0',
    'disk-26-12-2',
    'disk-26-12-1',
  ]);
  expect(out[2]!.notesMd).toContain('Sửa lỗi');
});

test('rssDate: ngày hỏng ⇒ null, không "Invalid Date"', () => {
  expect(rssDate('khong-phai-ngay')).toBeNull();
  expect(rssDate(null)).toBeNull();
  expect(rssDate('2026-12-10T00:00:00Z')).toBe('Thu, 10 Dec 2026 00:00:00 GMT');
});

test('entryAnchor chỉ gồm [a-z0-9-]', () => {
  expect(entryAnchor('disk', '26.12.2-beta+1')).toBe('disk-26-12-2-beta-1');
});

test('notesPlain bỏ cú pháp markdown và cắt độ dài', () => {
  expect(notesPlain('## Mới\n- **Sửa** [lỗi](https://x)\n```\ncode\n```')).toBe('Mới Sửa lỗi');
  const long = notesPlain('a'.repeat(600));
  expect(long.length).toBe(500);
  expect(long.endsWith('…')).toBe(true);
});

describe('trang + feed (quét nguồn)', () => {
  test('/changelog là ISR qua keepStaleOnFailure và có RSS riêng', () => {
    const s = src('pages/changelog.tsx');
    expect(s).toMatch(/keepStaleOnFailure\(r\.failed, '\/changelog'\)/);
    expect(s).toMatch(/feed\.xml\?type=release/);
    // Bộ lọc sống trong URL, không đọc tham số lúc dựng (ISR).
    expect(s).toMatch(/router\.query\.app/);
  });

  test('feed.xml: type lạ ⇒ 404, lỗi backend ⇒ NÉM (orThrow)', () => {
    const s = src('pages/feed.xml.ts');
    expect(s).toMatch(/query\.type !== 'release'[^\n]*notFound: true/);
    expect(s).toMatch(/orThrow\(await api\.releases\(50\)/);
  });

  test('/changelog có trong sitemap và chân trang', () => {
    expect(src('pages/sitemap.xml.ts')).toContain("path: '/changelog'");
    expect(src('pages/changelog.tsx')).toMatch(/noindex=\{entries\.length === 0\}/);
    expect(
      readFileSync(join(__dirname, '../../../packages/ui/src/components/SiteFooter.tsx'), 'utf8')
    ).toMatch(/'\/changelog'/);
  });
});
