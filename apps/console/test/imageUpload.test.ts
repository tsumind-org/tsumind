import { fitWithin, MAX_EDGE } from '../lib/imageUpload';

describe('imageUpload.fitWithin (ED-07)', () => {
  test('ảnh nhỏ giữ nguyên, không phóng to', () => {
    expect(fitWithin(800, 600)).toEqual({ w: 800, h: 600 });
  });
  test('cạnh dài bị thu về 2000 và giữ tỉ lệ', () => {
    expect(fitWithin(4000, 3000)).toEqual({ w: MAX_EDGE, h: 1500 });
    expect(fitWithin(1000, 8000)).toEqual({ w: 250, h: MAX_EDGE });
  });
  test('không bao giờ ra cạnh 0', () => {
    expect(fitWithin(100000, 1).h).toBeGreaterThanOrEqual(1);
  });
});
