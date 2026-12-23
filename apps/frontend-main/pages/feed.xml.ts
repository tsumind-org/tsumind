import { MAIN_URL } from '@tsumind/ui';
import { api, orThrow } from '../lib/api';
import { appHref, buildChangelog, notesPlain, rssDate } from '../lib/changelog';
import type { GetServerSidePropsContext, GetServerSidePropsResult } from 'next';

// RSS 2.0 cho bản phát hành (cùng nguồn với `/changelog`).

const XML_ENTITY: Record<string, string> = {
  '<': 'lt',
  '>': 'gt',
  '&': 'amp',
  "'": 'apos',
  '"': 'quot',
};

// `?? c` giữ nguyên ký tự khi bảng thiếu, thay vì chèn "undefined" vào giữa XML.
const esc = (s: unknown): string =>
  String(s == null ? '' : s).replace(/[<>&'"]/g, (c) => `&${XML_ENTITY[c] ?? c};`);

type Ctx = GetServerSidePropsContext;
type Result = GetServerSidePropsResult<Record<string, never>>;

const send = (res: Ctx['res'], xml: string): Result => {
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
  res.write(xml);
  res.end();
  return { props: {} };
};

// `?type=release` (PG-11, TDD 7.7): RSS bản phát hành, cùng nguồn với `/changelog` (lib/changelog.ts).
// Mỗi item là MỘT phiên bản của một app; guid không phải URL (neo trong trang có thể đổi khi đổi tên app)
// mà là `release:<slug>@<phiên bản>` - reader không báo lại bản cũ là bài mới.
async function releaseFeed(res: Ctx['res']): Promise<Result> {
  // Lỗi ⇒ NÉM: feed 0 item nói với reader rằng không còn bản phát hành nào.
  const entries = buildChangelog(orThrow(await api.releases(50), 'danh sách bản phát hành'));
  const items = entries
    .map((e) => {
      const link = `${MAIN_URL}/changelog#${e.id}`;
      return [
        '    <item>',
        `      <title>${esc(`${e.projectName} ${e.version}`)}</title>`,
        `      <link>${esc(link)}</link>`,
        `      <guid isPermaLink="false">${esc(`release:${e.projectSlug}@${e.version}`)}</guid>`,
        rssDate(e.publishedAt) ? `      <pubDate>${rssDate(e.publishedAt)}</pubDate>` : null,
        `      <category>${esc(e.projectName)}</category>`,
        `      <description>${esc(
          notesPlain(e.notesMd) || `Tải về: ${MAIN_URL}${appHref(e.projectSlug)}`
        )}</description>`,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');
  const newest = entries[0]?.publishedAt;
  const latest = newest ? new Date(newest) : new Date(0);
  return send(
    res,
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Bản phát hành TsuMIND</title>
    <link>${esc(`${MAIN_URL}/changelog`)}</link>
    <description>Bản phát hành mới của các ứng dụng TsuMIND, có SHA-256 và chữ ký Ed25519.</description>
    <language>vi</language>
    <lastBuildDate>${latest.toUTCString()}</lastBuildDate>
    <atom:link href="${esc(`${MAIN_URL}/feed.xml?type=release`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`
  );
}

export async function getServerSideProps({ res, query }: Ctx): Promise<Result> {
  // Feed blog đã gỡ 24/12/2026: `/feed.xml` trần nay cũng là feed bản phát hành. Tham số khác ⇒ 404, không âm thầm
  // trả feed này cho một URL nói là feed khác.
  if (query.category !== undefined) return { notFound: true };
  if (query.type !== undefined && query.type !== 'release') return { notFound: true };
  return releaseFeed(res);
}

export default function Feed() {
  return null;
}
