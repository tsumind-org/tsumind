import fs from 'fs';
import path from 'path';
import { isStoppedRelease, nextTab } from '../lib/releasePlatform';

// `@tsumind/ui` (index.tsx, JSX) không qua được ts-jest môi trường node; hằng ADR-0009 lấy thẳng từ nguồn,
// cùng cách trustData.test.ts - giá trị thật, không giả.
jest.mock('@tsumind/ui', () => jest.requireActual('../../../packages/ui/src/lib/ecosystem'));

// Phase UX3-m + HD-0193: hộp thoại tải (DownloadModal) không dẫn tới bản của nền tảng đã dừng (ADR-0009) và thanh tab đi được bằng
// phím mũi tên (chú thích của nó vẫn đòi điều này nhưng trước 03/12/2026 mã không làm).
describe('isStoppedRelease (ADR-0009)', () => {
  it('macOS + Linux đã dừng, Windows/Android/Web/Mã nguồn thì không', () => {
    expect(isStoppedRelease('MACOS', 'bat-ky')).toBe(true);
    expect(isStoppedRelease('LINUX', 'bat-ky')).toBe(true);
    for (const p of ['WINDOWS', 'ANDROID', 'WEB', 'SOURCE'] as const)
      expect(isStoppedRelease(p, 'bat-ky')).toBe(false);
  });

  it('ngoại lệ mục 4: Lotus Share làm Linux song song', () => {
    expect(isStoppedRelease('LINUX', 'lotus')).toBe(false);
    expect(isStoppedRelease('MACOS', 'lotus')).toBe(true);
  });
});

describe('nextTab (WAI-ARIA Tabs)', () => {
  const tabs = ['A', 'B', 'C'];
  it('mũi tên vòng quanh, Home/End về hai đầu, phím khác bỏ qua', () => {
    expect(nextTab(tabs, 'A', 'ArrowRight')).toBe('B');
    expect(nextTab(tabs, 'C', 'ArrowRight')).toBe('A');
    expect(nextTab(tabs, 'A', 'ArrowLeft')).toBe('C');
    expect(nextTab(tabs, 'B', 'Home')).toBe('A');
    expect(nextTab(tabs, 'B', 'End')).toBe('C');
    expect(nextTab(tabs, 'B', 'Enter')).toBeNull();
    expect(nextTab([], 'A', 'ArrowRight')).toBeNull();
  });
});

test('DownloadModal dùng cả hai (quét nguồn): tab có onKeyDown + tabpanel, lọc nền tảng đã dừng', () => {
  const src = fs.readFileSync(path.join(__dirname, '../components/DownloadModal.tsx'), 'utf8');
  expect(src).toMatch(/onKeyDown=\{\(e\) => onTabKey\(e, p\)\}/);
  expect(src).toMatch(/role="tabpanel"/);
  expect(src).toMatch(/tabIndex=\{chon \? 0 : -1\}/);
  expect(src).toMatch(/!isStoppedRelease\(p, project\.slug\)/);
  expect(src).not.toMatch(/ECO_PAUSED_LABEL|Tạm dừng/);
});
