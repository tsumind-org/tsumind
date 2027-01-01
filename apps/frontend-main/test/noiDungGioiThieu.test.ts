import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// Chủ dự án 01/01/2027: nội dung giới thiệu không nhắc "mã nguồn mở", "không quảng cáo", "miễn phí".
// Chỉ quét chữ hiển thị: chú thích mã được bỏ qua. Nghĩa khác (nội quy cấm quảng cáo, lý do báo cáo) miễn theo dòng dưới.
const GOC = join(__dirname, '..', '..', '..');
const THU_MUC = [
  'apps/frontend-main/pages',
  'apps/frontend-main/components',
  'apps/frontend-main/lib',
  'apps/id/pages',
  'apps/id/components',
  'apps/id/lib',
  'apps/console/pages',
  'packages/ui/src',
];
const CAM = /nguồn mở|open[- ]source|quảng cáo|miễn phí|ad-free|no ads/i;
const MIEN: [string, RegExp][] = [
  ['apps/frontend-main/pages/terms.tsx', /chiếm đoạt tài sản|thư rác, quảng cáo trá hình/],
  ['apps/frontend-main/pages/rules.tsx', /quảng cáo trá hình/],
  ['apps/frontend-main/components/ReportDialog.tsx', /Spam hoặc quảng cáo/],
];

function tep(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? tep(join(dir, d.name))
      : /\.(tsx?|json)$/.test(d.name)
        ? [join(dir, d.name)]
        : []
  );
}

// Bỏ dòng `//` TRƯỚC: chú thích chứa `/people/*` mà còn lại thì bị hiểu là mở khối, nuốt mất mã phía sau.
const boChuThich = (s: string) =>
  s.replace(/(^|\s)\/\/.*$/gm, '$1').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ''));

test('chú thích có dấu /* không nuốt mã phía sau', () => {
  expect(boChuThich("// tới /people/*\nconst a = 'miễn phí';\n/* x */")).toContain('miễn phí');
});

test('chữ hiển thị không nhắc mã nguồn mở, quảng cáo, miễn phí', () => {
  const ds = THU_MUC.flatMap((d) => tep(join(GOC, d)));
  expect(ds.length).toBeGreaterThan(100);
  const loi: string[] = [];
  for (const f of ds) {
    const ten = relative(GOC, f);
    if (ten.endsWith('contributors.json')) continue;
    // Nối dòng: câu trong JSX hay bị Prettier ngắt giữa cụm từ.
    const dong = boChuThich(readFileSync(f, 'utf8')).split('\n');
    dong.forEach((d, i) => {
      const cau = `${d.trim()} ${(dong[i + 1] || '').trim()}`;
      if (!CAM.test(cau)) return;
      if (MIEN.some(([t, re]) => t === ten && re.test(`${(dong[i - 1] || '').trim()} ${cau}`)))
        return;
      loi.push(`${ten}:${i + 1}: ${cau.slice(0, 120)}`);
    });
  }
  expect(loi).toEqual([]);
});
