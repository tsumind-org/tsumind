// Chỉ công bố contact@, security@, privacy@ (chủ dự án 24/12/2026, EMAIL.md mục 3.1). Địa chỉ khác lọt vào trang công khai
// là hoặc không ai nhận (tsumind.com trả 550), hoặc phơi hộp thư kỹ thuật cho thư rác.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const EMAIL_HE = /\b([a-z0-9._-]+)@(?:tsumind|tsudev)\.com\b/g; // TMNC-EXCEPTION: quét cả tên miền cũ

const root = join(__dirname, '../../..');
const DIRS = [
  'apps/frontend-main/pages',
  'apps/frontend-main/components',
  'apps/frontend-main/lib',
  'apps/frontend-main/public/.well-known',
  'apps/id/pages',
  'apps/id/components',
  'packages/ui/src',
];

test('trang công khai chỉ có ba địa chỉ được công bố', () => {
  const la = new Set<string>();
  let n = 0;
  for (const d of DIRS)
    for (const f of readdirSync(join(root, d), { recursive: true }) as string[]) {
      if (!/\.(tsx?|txt|json)$/.test(f)) continue;
      const src = readFileSync(join(root, d, f), 'utf8').replace(/^\s*(\/\/|\*).*$/gm, '');
      for (const [, ten] of src.matchAll(EMAIL_HE)) {
        n++;
        if (!['contact', 'security', 'privacy'].includes(ten as string))
          la.add(`${d}/${f}: ${ten}@`);
      }
    }
  expect(n).toBeGreaterThan(3);
  expect([...la]).toEqual([]);
});
