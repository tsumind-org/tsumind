import { readFileSync } from 'fs';
import { join } from 'path';
import { RETIRED_APPS, retiredAppNotice } from '../lib/retiredApps';

// Ngày trên thông báo và ngày máy chủ xoá phải là MỘT: lệch nhau thì hoặc xoá sớm hơn đã hứa, hoặc hứa mà không xoá.
const ROOT = join(__dirname, '..', '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

test('mỗi ứng dụng trong thông báo có cùng ngày với máy chủ', () => {
  const server = read('services/auth-service/src/retiredClients.ts');
  const dates = new Map(
    [...server.matchAll(/(\w+): \{ retireAt: '(\d{4})-(\d{2})-(\d{2})T00:00:00\+07:00' \}/g)].map(
      (m) => [m[1], `${m[4]}/${m[3]}/${m[2]}`]
    )
  );
  // Máy chủ sẽ xoá ứng dụng nào thì thông báo phải có ứng dụng đó.
  expect(RETIRED_APPS.map((a) => a.clientId).sort()).toEqual(Array.from(dates.keys()).sort());
  for (const a of RETIRED_APPS)
    expect([a.clientId, dates.get(a.clientId)]).toEqual([a.clientId, a.date]);
});

test('thông báo nêu ngày, và có ở cả /privacy lẫn trang Ứng dụng kết nối', () => {
  for (const a of RETIRED_APPS) expect(retiredAppNotice(a)).toContain(a.date);
  for (const p of ['apps/frontend-main/pages/privacy.tsx', 'apps/id/pages/settings/connected.tsx'])
    expect(read(p)).toMatch(/retiredAppNotice\(/);
});
