import type { EcoApp } from '@tsumind/ui';

// App có ít nhất một gói cài bằng lệnh. Website thuần (Tsu 2015) thì không: đừng mời "Thêm vào lệnh cài", lệnh gộp sẽ
// ra rỗng.
export const coGoiCai = (a: Pick<EcoApp, 'winget' | 'scoop' | 'pkg'>): boolean =>
  Boolean(a.winget || a.scoop || a.pkg);
