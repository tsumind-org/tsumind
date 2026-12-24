// BCND: nút + hộp thoại báo cáo nội dung và BFF của nó (kiểm theo NGUỒN, như các test canh khác của app).
import { readFileSync } from 'fs';
import { join } from 'path';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

describe('BFF /api/reports', () => {
  const s = src('pages/api/reports.ts');
  test('IP do CHÍNH proxy đặt từ clientIp (CF-Connecting-IP), không chuyển header của client', () => {
    expect(s).toMatch(/clientIp\(req\.headers/);
    expect(s).toMatch(/'x-tsu-client-ip': ip/);
    expect(s).not.toMatch(/req\.headers\[['"]x-tsu-client-ip['"]\]/);
    expect(s).not.toMatch(/x-forwarded-for/i);
  });
  test('chặn gọi chéo origin', () => {
    expect(s).toMatch(/!isSameOrigin\(req\.headers\)/);
  });
  test('mang internal token, chỉ POST, chỉ chuyển trường đã biết', () => {
    expect(s).toMatch(/internalHeaders\('POST'/);
    expect(s).toMatch(/Allow', 'POST'/);
    expect(s).toMatch(/FIELDS/);
  });
});

describe('ReportButton / ReportDialog', () => {
  test('hộp thoại nạp ĐỘNG, không vào gói của trang đọc', () => {
    const b = src('components/ReportButton.tsx');
    expect(b).toMatch(/dynamic\(\(\) => import\('\.\/ReportDialog'\)/);
    expect(b).toMatch(/href="\/rules#bao-cao"/);
    expect(b).toMatch(/preventDefault/);
    // Neo của liên kết dự phòng phải có thật.
    expect(src('pages/rules.tsx')).toContain("id: 'bao-cao'");
  });
  test('dùng Modal của design system, Turnstile, ô đồng ý và đủ lý do', () => {
    const d = src('components/ReportDialog.tsx');
    expect(d).toMatch(/Modal/);
    expect(d).toMatch(/<Turnstile/);
    expect(d).toMatch(/truthful/);
    for (const r of [
      'SPAM',
      'SAI_SU_THAT',
      'VI_PHAM_BAN_QUYEN',
      'NOI_DUNG_DOC_HAI',
      'LUA_DAO',
      'DU_LIEU_CA_NHAN',
      'KHAC',
    ]) {
      expect(d).toContain(`'${r}'`);
    }
  });
  test.each(['pages/projects/[slug].tsx', 'pages/apps/[slug].tsx', 'pages/people/[username].tsx'])(
    '%s gắn ReportButton',
    (file) => {
      expect(src(file)).toMatch(/<ReportButton/);
    }
  );
  test('trang ứng dụng hiện nút cả khi chưa có dự án trong DB', () => {
    const s = src('pages/apps/[slug].tsx');
    expect(s).toMatch(/<ReportButton targetType="APP" targetSlug=\{app\.id\}/);
    expect(s).not.toMatch(/\{project && \(\s*<p[^>]*>\s*Thấy nội dung sai/);
  });
  test('site key Turnstile có route ở app này', () => {
    expect(src('pages/api/report-site-key.ts')).toMatch(/TURNSTILE_SITE_KEY/);
  });
});
