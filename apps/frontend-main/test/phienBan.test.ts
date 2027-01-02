import { nhatKyTu, nhipPhienBan, ngayCuaPhienBan, phienBanTu } from '../lib/phienBan';

jest.mock('@tsumind/ui', () => jest.requireActual('../../../packages/ui/src/lib/ecosystem'));
jest.mock('../lib/versionsPair', () => ({ getPair: jest.fn() }));

const KE = {
  products: {
    tsutramon: {
      channels: { github: { latest: '26.12.2403', recent: ['26.12.2403', '26.12.1001'] } },
    },
    qulythuchi: { channels: { github: { latest_pre: '26.12.2401-beta.1' } } },
    'chu-chim-vo-canh': { channels: { github: { latest: '1.2.0' } } },
  },
};

test('ngày đọc từ số phiên bản; sai dạng hoặc ngày không có thật thì không có ngày', () => {
  expect(ngayCuaPhienBan('26.12.2403')).toBe('2026-12-24');
  expect(ngayCuaPhienBan('26.12.2401-beta.1')).toBe('2026-12-24');
  expect(ngayCuaPhienBan('26.13.0101')).toBeNull();
  expect(ngayCuaPhienBan('26.02.3001')).toBeNull();
  expect(ngayCuaPhienBan('1.2.0')).toBeNull();
});

test('ghép khoá bản kê với id danh bạ; thiếu bản kê thì rỗng', () => {
  const p = phienBanTu(KE);
  expect(p.trafficmonitor).toEqual({ version: '26.12.2403', date: '2026-12-24' });
  expect(p.qulythuchi?.version).toBe('26.12.2401-beta.1');
  expect(p['chu-chim-vo-canh']).toEqual({ version: '1.2.0', date: null });
  expect(phienBanTu({})).toEqual({});
});

test('mục nhật ký không trùng bản và không mang nhãn chữ ký', () => {
  const ds = nhatKyTu(KE);
  expect(ds.map((e) => `${e.projectSlug}@${e.version}`).sort()).toEqual([
    'qulythuchi@26.12.2401-beta.1',
    'trafficmonitor@26.12.1001',
    'trafficmonitor@26.12.2403',
  ]);
  expect(ds.every((e) => !e.signed)).toBe(true);
});

test('không đọc được bản kê thì trang dựng lại sớm hơn', () => {
  expect(nhipPhienBan(false, 3600)).toBe(3600);
  expect(nhipPhienBan(true, 3600)).toBeLessThanOrEqual(60);
});
