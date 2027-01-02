import type { EcoApp } from '@tsumind/ui';

// JSON-LD của `/apps/[slug]` (TDD v2 mục 7.4, PG-07). Tách khỏi trang và chỉ import KIỂU từ @tsumind/ui để
// jest của frontend-main nạp được (nó không dựng TSX/@tsumind/ui); `baseUrl` = MAIN_URL do trang truyền vào.

// schema.org `applicationCategory` theo nhóm của `ecosystem.ts`.
const SCHEMA_CATEGORY: Record<EcoApp['category'], string> = {
  system: 'UtilitiesApplication',
  files: 'UtilitiesApplication',
  network: 'UtilitiesApplication',
  work: 'BusinessApplication',
  measure: 'UtilitiesApplication',
  archive: 'UtilitiesApplication',
};
const SCHEMA_OS: Record<EcoApp['platforms'][number], string> = {
  windows: 'Windows',
  android: 'Android',
  apple: 'macOS, iOS',
  linux: 'Linux',
};

/** JSON-LD `SoftwareApplication` (thuần - có test). */
export function appJsonLd(
  app: Pick<
    EcoApp,
    'id' | 'slug' | 'name' | 'tagline' | 'category' | 'platforms' | 'website' | 'web'
  >,
  baseUrl: string,
  version?: string | null
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: app.name,
    description: app.tagline,
    url: `${baseUrl}/apps/${app.slug ?? app.id}`,
    applicationCategory: SCHEMA_CATEGORY[app.category],
    operatingSystem: [...(app.web ? ['Web'] : []), ...app.platforms.map((p) => SCHEMA_OS[p])].join(
      ', '
    ),
    ...(version ? { softwareVersion: version } : {}),
    author: { '@type': 'Organization', name: 'TsuMIND', url: baseUrl },
    ...(app.website ? { sameAs: [app.website] } : {}),
  };
}

/**
 * JSON trong `<script>`: thoát `<` và hai ký tự xuống dòng JS để chuỗi dữ liệu không đóng được thẻ
 * (`</script>`) - dữ liệu JSON-LD lấy cả từ backend (`Project`).
 */
export function jsonLdText(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
