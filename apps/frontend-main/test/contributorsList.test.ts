// Giữ tệp là MODULE (xem searchHeader.test.ts).
export {};

import {
  ecoContributorAvatarUrl,
  ecoContributorsListUrl,
  parseContributorList,
} from '../lib/contributors';
// Số trên nhãn thẻ app = bản chụp này theo repo (packages/ui/test/ecosystem.test.ts canh phía danh bạ app).
import SNAP from '../../../packages/ui/src/lib/contributors.json';

describe('danh sách người đóng góp tự host cho modal (ECO-h)', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('node:fs');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { join } = require('node:path');
  const PUB = join(__dirname, '../public');
  const DIR = join(PUB, 'nguoi-dong-gop');
  type Person = { id: string; login: string; contributions: number };
  type List = { total: number; people: Person[] };
  const read = (url: string): List => JSON.parse(fs.readFileSync(join(PUB, url), 'utf8'));
  const counts: Record<string, number> = SNAP.repos;
  const withPeople = Object.entries(counts)
    .filter(([repo, n]) => n > 0 && (SNAP.visibility as Record<string, string>)[repo] === 'public')
    .map(([repo, n]) => ({ repo, contributors: n }));

  it('mỗi app có người đóng góp có tệp danh sách, đủ đúng số trên nhãn', () => {
    expect(withPeople.length).toBeGreaterThan(0);
    for (const app of withPeople) {
      const list = read(ecoContributorsListUrl(app.repo));
      expect({ n: list.people.length, total: list.total }).toEqual({
        n: app.contributors,
        total: app.contributors,
      });
    }
  });

  it('login an toàn cho href, ID số, avatar tự host đủ và không thừa, không URL GitHub trong dữ liệu', () => {
    const files: string[] = fs.readdirSync(DIR).filter((f: string) => f.endsWith('.json'));
    const names = new Set(withPeople.map((a) => ecoContributorsListUrl(a.repo).split('/').pop()));
    const ids = new Set<string>();
    for (const f of files) {
      const txt = fs.readFileSync(join(DIR, f), 'utf8');
      expect(txt).not.toMatch(/https?:/);
      const list: List = JSON.parse(txt);
      expect(names.has(f)).toBe(true);
      expect(list).not.toHaveProperty('repo'); // HD-0220: tệp công khai không mang `<chủ>/<repo>`
      for (const p of list.people) {
        expect(p.login).toMatch(/^[A-Za-z0-9-]{1,39}$/);
        expect(p.id).toMatch(/^[1-9]\d{0,19}$/);
        expect(Number.isSafeInteger(p.contributions)).toBe(true);
        ids.add(p.id);
      }
    }
    const avatars: string[] = fs.readdirSync(join(DIR, 'a'));
    const want = Array.from(ids, (id) => `${id}.webp`);
    expect(avatars.sort()).toEqual(want.sort());
    expect(ecoContributorAvatarUrl('29850')).toBe('/nguoi-dong-gop/a/29850.webp');
  });
});

describe('parseContributorList (modal ECO-h)', () => {
  it('chỉ nhận login/ID đúng dạng - login đi vào href, ID vào đường ảnh', () => {
    expect(parseContributorList(null)).toBeNull();
    expect(parseContributorList({ people: 'x' })).toBeNull();
    expect(
      parseContributorList({
        people: [
          { id: '1', login: 'ok-name', contributions: 3 },
          { id: '2', login: 'javascript:alert(1)', contributions: 1 },
          { id: '../x', login: 'bad-id', contributions: 1 },
          { id: '3', login: 'no-count' },
        ],
      })
    ).toEqual([{ id: '1', login: 'ok-name', contributions: 3 }]);
  });
});
