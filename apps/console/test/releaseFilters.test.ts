import { releaseFilterFromQuery } from '../lib/releaseFilters';

const STATES = ['OK', 'DA_THU_HOI'];

describe('bộ lọc an ninh phát hành từ URL', () => {
  test('nhận giá trị hợp lệ', () => {
    expect(releaseFilterFromQuery({ state: 'OK', platform: 'WINDOWS' }, STATES)).toEqual({
      state: 'OK',
      platform: 'WINDOWS',
    });
  });

  test('bỏ giá trị lạ và tham số lặp', () => {
    expect(releaseFilterFromQuery({ state: 'XYZ', platform: ['ANDROID', 'WEB'] }, STATES)).toEqual({
      state: '',
      platform: '',
    });
  });
});
