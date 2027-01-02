/**
 * ECO-c: khối giới thiệu TsuMIND ở trang chủ chỉ dùng nội dung trong `docs/ho-so-tac-gia.md` (không tự thêm), ô "Chờ cập
 * nhật" không hiện; ảnh đại diện và linh vật là tệp WebP trong suốt của chính site; hướng dẫn SmartScreen sống ở `/install#windows-canh-bao`
 * và có lối vào từ hộp tải về.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { HO_SO_TAC_GIA } from '../lib/hoSoTacGia';

const read = (...p: string[]) => readFileSync(join(__dirname, '..', ...p), 'utf8');
const nguon = read('..', '..', 'docs', 'ho-so-tac-gia.md');

const chuoi: string[] = [
  HO_SO_TAC_GIA.name,
  HO_SO_TAC_GIA.title,
  ...HO_SO_TAC_GIA.strengths,
  ...HO_SO_TAC_GIA.tech.flatMap((t) => [t.group, ...t.items]),
  ...HO_SO_TAC_GIA.links.map((l) => l.href.replace(/^mailto:/, '')),
];

test.each(chuoi)('"%s" có nguyên văn trong docs/ho-so-tac-gia.md', (s) => {
  expect(nguon).toContain(s);
});

test('mỗi câu giới thiệu có trong mục 2 của tệp nguồn (bỏ ngắt dòng)', () => {
  const phang = nguon.replace(/\s+/g, ' ');
  for (const cau of HO_SO_TAC_GIA.intro) expect(phang).toContain(cau);
});

test('không đưa ô "Chờ cập nhật" lên website', () => {
  expect(JSON.stringify(HO_SO_TAC_GIA)).not.toMatch(/Chờ cập nhật/i);
});

test('ảnh tác giả: tệp của chính site, tồn tại, WebP có kênh trong suốt', () => {
  const src = read('components', 'AuthorProfile.tsx');
  expect(src).not.toMatch(/https?:\/\/[^'"\s]*\.(png|jpe?g|webp|svg|avif)/);
  const tep = [...new Set(src.match(/\/tac-gia\/[a-z0-9-]+\.webp/g))];
  expect(tep).toHaveLength(5);
  for (const t of tep) {
    const b = readFileSync(join(__dirname, '..', 'public', t));
    expect(b.toString('latin1', 8, 16)).toBe('WEBPVP8X');
    expect(b[20]! & 0x10).toBe(0x10); // cờ alpha của khối VP8X
  }
});

test('trang chủ dùng hồ sơ tác giả, không còn khối cảnh báo Windows', () => {
  const home = read('pages', 'index.tsx');
  expect(home).toContain('<AuthorProfile />');
  expect(home).not.toContain('Tải về rồi mà Windows cảnh báo?');
});

test('hướng dẫn SmartScreen nằm trong /install và có lối vào từ hộp tải về', () => {
  const install = read('pages', 'install.tsx');
  expect(install).toContain('id="windows-canh-bao"');
  // Cả hai mục cảnh báo phải bắt so mã TRƯỚC khi chỉ cách bỏ qua cảnh báo.
  const muc = (id: string) => install.slice(install.indexOf(`id="${id}"`)).split('</section>')[0]!;
  for (const [id, boQua] of [
    ['windows-canh-bao', 'Vẫn chạy'],
    ['android-canh-bao', 'Chỉ cấp quyền'],
  ] as const) {
    const m = muc(id);
    expect(m.indexOf('href="#tu-kiem"')).toBeGreaterThan(0);
    expect(m.indexOf('href="#tu-kiem"')).toBeLessThan(m.indexOf(boQua));
  }
  expect(read('components', 'DownloadModal.tsx')).toContain('href="/install#windows-canh-bao"');
});

test('tên thương hiệu là ảnh chữ TSUMIND; không nhắc tên cũ, chi phí, tên cá nhân', () => {
  expect(read('components', 'AuthorProfile.tsx')).toContain('<Logo variant="wordmark"');
  const s = JSON.stringify(HO_SO_TAC_GIA);
  expect(s).not.toMatch(/trước đây|TsuDEV|chi phí|0 đồng/i); // TMNC-EXCEPTION: test cấm tên cũ
  expect(HO_SO_TAC_GIA.name).toBe('TsuMIND');
  expect(s).not.toMatch(/lập trình viên độc lập|hệ sinh thái/i);
  expect(read('components', 'AuthorProfile.tsx')).not.toMatch(/Tác giả\s*</);
});

test('không liên kết tới GitHub (HD-0220)', () => {
  expect(JSON.stringify(HO_SO_TAC_GIA).toLowerCase()).not.toContain('github.com');
});
