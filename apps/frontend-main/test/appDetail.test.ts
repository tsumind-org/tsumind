import { readFileSync } from 'fs';
import { join } from 'path';
import { appJsonLd, jsonLdText } from '../lib/appJsonLd';

// UX3-c3: PG-07 `/apps/[slug]` (ISR + JSON-LD) và PG-05 bộ lọc `/apps` vào URL.
const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

const APP = {
  id: 'tsudisk',
  name: 'TsuDisk',
  tagline: 'Dọn ổ đĩa',
  category: 'system' as const,
  platforms: ['windows' as const, 'android' as const],
  website: 'https://disk.tsumind.com',
};

describe('JSON-LD SoftwareApplication', () => {
  test('đủ trường bắt buộc, URL chính tắc, giá 0', () => {
    const ld = appJsonLd(APP, 'https://tsumind.com', '1.2.3');
    expect(ld).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'TsuDisk',
      url: 'https://tsumind.com/apps/tsudisk',
      operatingSystem: 'Windows, Android',
      applicationCategory: 'UtilitiesApplication',
      softwareVersion: '1.2.3',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' },
      sameAs: ['https://disk.tsumind.com'],
    });
  });

  test('không có phiên bản thì không khai softwareVersion', () => {
    expect(appJsonLd(APP, 'https://tsumind.com')).not.toHaveProperty('softwareVersion');
  });

  test('chuỗi dữ liệu không đóng được thẻ <script>, vẫn là JSON hợp lệ', () => {
    const txt = jsonLdText({ name: '</script><script>alert(1)</script> ' });
    expect(txt).not.toContain('<');
    expect(txt).not.toContain(' ');
    expect(JSON.parse(txt).name).toBe('</script><script>alert(1)</script> ');
  });
});

describe('/apps/[slug]', () => {
  const page = src('pages/apps/[slug].tsx');

  test('dựng trước từ ECOSYSTEM_APPS, slug lạ 404; JSON-LD qua Seo', () => {
    expect(page).toMatch(/paths: ECOSYSTEM_APPS\.map/);
    expect(page).toContain("if (!app) return notFoundResult(undefined, '/apps/[slug]');");
    expect(page).toContain('jsonLd={appJsonLd(app, MAIN_URL');
    expect(src('components/Seo.tsx')).toContain('type="application/ld+json"');
  });

  test('không có Project cùng slug KHÔNG phải 404 (app chỉ phát hành trên GitHub)', () => {
    expect(page.match(/notFoundResult\(/g)).toHaveLength(1);
  });

  test('vào sitemap; thẻ app dẫn tới trang chi tiết', () => {
    expect(src('pages/sitemap.xml.ts')).toContain('path: `/apps/${a.id}`');
    expect(src('components/EcoAppCard.tsx')).toContain('href={`/apps/${app.id}`}');
  });
});

describe('PG-05: bộ lọc /apps vào URL', () => {
  const page = src('pages/apps.tsx');
  test('đọc ?nen-tang= và ghi lại bằng router.replace nông', () => {
    expect(page).toContain("router.query['nen-tang']");
    expect(page).toMatch(
      /router\.replace\(\{ pathname: '\/apps', query: next \}[\s\S]*?shallow: true/
    );
  });
});

describe('UX3-c3b: /apps/[slug] đủ khung TDD 7.4', () => {
  const page = src('pages/apps/[slug].tsx');

  test('nút Tải về theo nền tảng đoán từ UA, không đọc Client Hints', () => {
    expect(page).toContain('useGuessedTarget()');
    expect(page).toContain('Tải về cho {targetMeta.label}');
    expect(page).not.toMatch(/userAgentData|Sec-CH-UA/i);
    expect(src('lib/useGuessedTarget.ts')).toContain('guessInstallTarget(navigator.userAgent)');
  });

  test('"Tài liệu" và "Bài viết" là hai mục riêng, lọc theo tìm kiếm tên app', () => {
    expect(page).toContain("{ id: 'bai-viet', label: 'Bài viết' }");
    expect(page).toContain('id="tai-lieu"');
    expect(page).toContain('id="bai-viet"');
    expect(page).toContain("api.searchPosts(q('doc'))");
    expect(page).toContain("api.searchPosts(q('post'))");
  });

  test('tìm kiếm lỗi tính là lỗi ISR (giữ bản tốt, không cache mục rỗng)', () => {
    expect(page).toMatch(/const failed =[\s\S]*?rDocs\.failed \|\| rPosts\.failed/);
  });

  test('cột bên Cài nhanh: CommandStrip + SHA-256 + chữ ký', () => {
    expect(page).toContain('Cài nhanh');
    expect(page).toContain('cmd={sealed.sha256}');
    expect(page).toContain('Chữ ký Ed25519');
    expect(page).toContain('/install#tu-kiem');
  });
});

describe('PG-05: nút chọn trên thẻ có nhãn hiện + aria-pressed (F-12)', () => {
  const sc = src('components/SelectCircle.tsx');
  test('là nút aria-pressed có nhãn hiện, không còn checkbox chỉ có aria-label', () => {
    expect(sc).toContain('aria-pressed={checked}');
    expect(sc).toContain("'Thêm vào lệnh cài'");
    expect(sc).not.toContain('type="checkbox"');
  });
});
