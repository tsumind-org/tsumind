import { MAIN_URL } from '@tsumind/ui';
import { api, orThrow } from '../lib/api';
import { categoryPath, isCategorySlug, slimCategories } from '../lib/blogCategories';
import { appHref, buildChangelog, notesPlain, rssDate } from '../lib/changelog';
import type { GetServerSidePropsContext, GetServerSidePropsResult } from 'next';

// RSS 2.0 cho blog. Đọc bằng trình đọc feed, và cũng là cách các trang tổng hợp
// nội dung kỹ thuật lấy bài mà không cần crawl.
//
// Cố ý chỉ phát TÓM TẮT (excerpt), không phát toàn văn: nội dung bài là markdown
// được render phía trang, nhồi nguyên vào <description> sẽ ra HTML sai và trùng
// nội dung với chính trang gốc.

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
  // Lỗi ⇒ NÉM như feed blog: feed 0 item nói với reader rằng không còn bản phát hành nào.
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
  // `type` lạ ⇒ 404 (không âm thầm trả feed blog cho một URL nói là feed khác).
  if (query.type !== undefined) {
    if (query.type !== 'release' || query.category !== undefined) return { notFound: true };
    return releaseFeed(res);
  }
  // `?category=<slug>` (PG-08): RSS của MỘT chuyên mục. Slug sai dạng hoặc không có thật ⇒ 404,
  // KHÔNG phải feed 0 item (feed rỗng nói với reader rằng chuyên mục đã ngừng đăng).
  const rawCat = query.category;
  let category: { slug: string; name: string } | null = null;
  if (rawCat !== undefined) {
    if (!isCategorySlug(rawCat)) return { notFound: true };
    const cats = slimCategories(orThrow(await api.categories(), 'danh sách chuyên mục'));
    category = cats.find((c) => c.slug === rawCat) ?? null;
    if (!category) return { notFound: true };
  }
  // NÉM LỖI khi không đọc được, không phát ra feed rỗng. Một RSS 0 item nói với
  // mọi reader đang theo dõi rằng blog này đã ngừng đăng - và đó là điều đã xảy
  // ra suốt hai tháng kể từ khi Neon treo compute, trong khi endpoint vẫn trả
  // 200. Xem `lib/api.ts` § vì sao `orThrow` tồn tại.
  const posts = orThrow(
    await api.posts(50, category ? { category: category.slug } : {}),
    'danh sách bài viết'
  );
  const channelTitle = category ? `Blog TsuMIND - ${category.name}` : 'Blog TsuMIND';
  const channelLink = `${MAIN_URL}${category ? categoryPath(category.slug) : '/blog'}`;
  const selfLink = `${MAIN_URL}/feed.xml${category ? `?category=${category.slug}` : ''}`;

  const items = posts
    .map((p) =>
      [
        '    <item>',
        `      <title>${esc(p.title)}</title>`,
        `      <link>${esc(`${MAIN_URL}/blog/${p.slug}`)}</link>`,
        // guid phải ổn định và duy nhất; URL bài viết thoả cả hai.
        `      <guid isPermaLink="true">${esc(`${MAIN_URL}/blog/${p.slug}`)}</guid>`,
        p.createdAt ? `      <pubDate>${new Date(p.createdAt).toUTCString()}</pubDate>` : null,
        p.author && p.author.displayName
          ? `      <dc:creator>${esc(p.author.displayName)}</dc:creator>`
          : null,
        ...(Array.isArray(p.tags) ? p.tags.map((t) => `      <category>${esc(t)}</category>`) : []),
        `      <description>${esc(p.excerpt || '')}</description>`,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n');

  const newest = posts[0];
  const latest = newest?.createdAt ? new Date(newest.createdAt) : new Date(0);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${esc(channelTitle)}</title>
    <link>${esc(channelLink)}</link>
    <description>Bài viết &amp; hướng dẫn kỹ thuật trên TsuMIND.</description>
    <language>vi</language>
    <lastBuildDate>${latest.toUTCString()}</lastBuildDate>
    <atom:link href="${esc(selfLink)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return send(res, xml);
}

export default function Feed() {
  return null;
}
