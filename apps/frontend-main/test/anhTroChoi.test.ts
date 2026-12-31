import { existsSync, statSync } from 'fs';
import { join } from 'path';
import { ECO_GAMES } from '../../../packages/ui/src/lib/ecosystem';

// Ảnh chụp trò chơi ở băng chuyền trang chủ: thiếu tệp thì trang vẫn 200 nhưng khung ảnh vỡ.
describe('ảnh chụp trò chơi (WEB-0055)', () => {
  const games = ECO_GAMES.filter((g) => g.shot);

  it('mọi trò chơi Android đều có ảnh', () => {
    const android = ECO_GAMES.filter((g) => g.platform === 'android');
    expect(games.map((g) => g.id)).toEqual(android.map((g) => g.id));
  });

  it.each(games.map((g) => [g.id, g] as const))('%s: tệp có thật, nhẹ, có mô tả', (_id, g) => {
    const file = join(__dirname, '../public', g.shot!.src);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(60_000);
    expect(g.shot!.alt).toContain(g.name);
  });
});
