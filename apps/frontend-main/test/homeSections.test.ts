import { ECOSYSTEM_APPS } from '@tsumind/ui';
import { banGanDay } from '../lib/banGanDay';
jest.mock('@tsumind/ui', () => jest.requireActual('../../../packages/ui/src/lib/ecosystem'));

describe('trang chủ: bản phát hành gần đây', () => {
  const [a, b, c] = ECOSYSTEM_APPS;

  test('mới nhất trước, mỗi ứng dụng một dòng, bỏ bản không có ngày', () => {
    const r = banGanDay({
      [a!.id]: { version: '26.11.0101', date: '2026-11-01' },
      [b!.id]: { version: '26.12.0101', date: '2026-12-01' },
      [c!.id]: { version: '1.2.0', date: null },
    });
    expect(r.map((x) => x.app.id)).toEqual([b!.id, a!.id]);
  });

  test('tối đa năm dòng; không có bản kê thì rỗng', () => {
    const all = Object.fromEntries(
      ECOSYSTEM_APPS.map((x) => [x.id, { version: '26.12.0101', date: '2026-12-01' }])
    );
    expect(banGanDay(all)).toHaveLength(5);
    expect(banGanDay({})).toEqual([]);
  });
});
