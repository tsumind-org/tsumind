import { readFileSync } from 'fs';
import { join } from 'path';
import { ECOSYSTEM_APPS } from '../../../packages/ui/src/lib/ecosystem';
import { coGoiCai } from '../lib/goiCai';

const app = (id: string) => ECOSYSTEM_APPS.find((a) => a.id === id)!;

test('Tsu 2015 chỉ có website: không có gói cài', () => {
  expect(coGoiCai(app('tsu2015'))).toBe(false);
});

test('app có gói winget: có gói cài', () => {
  expect(coGoiCai(ECOSYSTEM_APPS.find((a) => a.winget)!)).toBe(true);
});

test('thẻ app dùng phép này để quyết định có nút "Thêm vào lệnh cài"', () => {
  const src = readFileSync(join(__dirname, '..', 'components', 'EcoAppCard.tsx'), 'utf8');
  expect(src).toContain('const selectable = selectableProp && coGoiCai(app);');
});
