// Giữ tệp là MODULE (xem searchHeader.test.ts).
export {};

import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Trang ĐỌC công khai phải là ISR, không phải SSR (kế hoạch Q4/2026 §6.4).
 *
 * Vì sao canh bằng quét NGUỒN: một trang quay lại getServerSideProps vẫn chạy
 * hoàn hảo ở dev, ở CI, ở E2E - chỉ khác là MỖI lượt xem trên production lại đi
 * Worker → Render → Neon. Không cổng nào đỏ; hoá đơn là hạn mức compute của
 * database, và ngày nó cạn thì cả site trống (sự cố 28/10/2026).
 *
 * Danh sách CỐ Ý đóng. KHÔNG thêm trang phụ thuộc người dùng hay tham số vào
 * đây (/search, /login, /settings/*, /admin/*): cache một trang per-user là lỗ
 * rò dữ liệu.
 */
const ROOT = join(__dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

const ISR_PAGES = [
  'pages/index.tsx',
  'pages/blog/index.tsx',
  'pages/blog/[slug].tsx',
  'pages/blog/chuyen-muc/[slug].tsx',
  'pages/docs/index.tsx',
  'pages/docs/[slug].tsx',
  'pages/projects/index.tsx',
  'pages/projects/[slug].tsx',
  'pages/apps/[slug].tsx',
  'pages/changelog.tsx',
  'pages/team.tsx',
  'pages/people/[username].tsx',
];

describe('trang đọc công khai là ISR', () => {
  test.each(ISR_PAGES)('%s dùng getStaticProps, không dùng getServerSideProps', (p) => {
    const src = read(p);
    expect(src).not.toMatch(/export\s+(async\s+)?function\s+getServerSideProps/);
    expect(src).toMatch(/export\s+async\s+function\s+getStaticProps/);
  });

  // HTML ISR có thể cũ hàng giờ; trình duyệt hydrate với giờ HIỆN TẠI. Chữ phụ thuộc
  // đồng hồ (Date.now(), "x ngày trước") lệch hai bên ⇒ React #418 - đã đo trên
  // production 14/11/2026 ở /blog. Ngày hiển thị phải là ngày tuyệt đối (lib/format).
  test.each(ISR_PAGES)('%s không render chữ phụ thuộc đồng hồ (Date.now/"trước")', (p) => {
    const src = read(p);
    expect(src).not.toMatch(/Date\.now\(\)/);
    expect(src).not.toMatch(/(phút|giờ|ngày) trước/);
  });

  test.each(ISR_PAGES)('%s đi qua keepStaleOnFailure - lỗi không ghi đè bản cache tốt', (p) => {
    // Trả props `failed: true` mà không ném thì Next CACHE LUÔN trang lỗi, và nó
    // sống tới lượt dựng lại sau - đúng thứ cache ở biên sinh ra để chặn.
    expect(read(p)).toMatch(/keepStaleOnFailure\(/);
  });

  test.each(ISR_PAGES.filter((p) => p.includes('[slug]')))(
    '%s dựng theo yêu cầu (fallback blocking), không khung rỗng',
    (p) => {
      expect(read(p)).toMatch(/fallback:\s*'blocking'/);
    }
  );
});

describe('hạ tầng cache ở biên', () => {
  test('open-next.config.ts bật R2 incremental cache và hàng đợi dựng lại', () => {
    const cfg = read('open-next.config.ts');
    expect(cfg).toMatch(/^\s*incrementalCache:\s*r2IncrementalCache/m);
    expect(cfg).toMatch(/^\s*queue:\s*memoryQueue/m);
  });

  test('wrangler.jsonc khai binding R2 đúng tên OpenNext đọc', () => {
    expect(read('wrangler.jsonc')).toMatch(/"binding":\s*"NEXT_INC_CACHE_R2_BUCKET"/);
    // memoryQueue gọi lại chính Worker qua binding này.
    expect(read('wrangler.jsonc')).toMatch(/"binding":\s*"WORKER_SELF_REFERENCE"/);
  });
});

describe('lib/isr.ts - lỗi lúc chạy GIỮ bản cũ', () => {
  const load = () => {
    jest.resetModules();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('../lib/isr') as typeof import('../lib/isr');
  };
  const prev = process.env.NEXT_PHASE;
  afterEach(() => {
    if (prev === undefined) delete process.env.NEXT_PHASE;
    else process.env.NEXT_PHASE = prev;
  });

  test('thành công ⇒ trang danh sách 1 giờ, trang slug 24 giờ', () => {
    const isr = load();
    expect(isr.keepStaleOnFailure(false, '/blog')).toBe(isr.REVALIDATE_LIST_SECONDS);
    expect(isr.keepStaleOnFailure(false, '/blog/[slug]')).toBe(isr.REVALIDATE_SLUG_SECONDS);
  });

  // Hạn mức Neon (07/12/2026): nhịp 300 giây cho mọi trang + crawler ⇒ Neon thức 18 giờ/ngày,
  // dự báo 142/100 CU-giờ. Hạ các nhịp này về phút là dựng lại đúng sự cố đó.
  test('nhịp dựng lại không ngắn hơn mức đã đo cho hạn mức Neon', () => {
    const isr = load();
    expect(isr.REVALIDATE_LIST_SECONDS).toBeGreaterThanOrEqual(3600);
    expect(isr.REVALIDATE_SLUG_SECONDS).toBeGreaterThanOrEqual(86400);
    expect(isr.REVALIDATE_NOT_FOUND_SECONDS).toBeGreaterThanOrEqual(7 * 86400);
  });

  test('thất bại lúc chạy ⇒ NÉM, để Next giữ bản cache tốt', () => {
    delete process.env.NEXT_PHASE;
    const isr = load();
    expect(() => isr.keepStaleOnFailure(true, '/x')).toThrow(/giữ bản cache/);
  });

  test('thất bại lúc build ⇒ không ném (build không hỏng), nhịp dựng lại ngắn', () => {
    process.env.NEXT_PHASE = 'phase-production-build';
    const isr = load();
    expect(isr.keepStaleOnFailure(true, '/x')).toBe(isr.REVALIDATE_ON_FAILURE_SECONDS);
  });
});

describe('slug không tồn tại giữ 404 lâu (hạn mức Neon, 07/12/2026)', () => {
  test.each(ISR_PAGES.filter((p) => p.includes('[slug]')))(
    '%s: nhánh notFound đi qua notFoundResult',
    (p) => {
      const src = read(p);
      // `/apps/[slug]`: slug lạ là app KHÔNG có trong danh mục tĩnh - không có lượt gọi backend nào để lấy `absent`.
      expect(src).toMatch(/return notFoundResult\((r\.absent|undefined), '/);
      expect(src).not.toMatch(/notFound: true, revalidate }/);
    }
  );
});
