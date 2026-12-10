// Giữ tệp là MODULE (xem searchHeader.test.ts).
export {};

/**
 * ECO-a0 (chủ dự án 10/12/2026): logo app/game trên thẻ trang chủ + /apps KHÔNG còn nền ô. Cổng chạy chính
 * `npm run eco:logo-kiem` (scripts/eco-logo-kiem.js) để nằm trong CI - thêm logo mới vẽ trên ô nền đặc
 * (ảnh app icon) là đỏ ở đây. Sửa: `packages/brand/build-eco-icons.js` mode 'cut-bg'.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { kiem } = require('../../../scripts/eco-logo-kiem.js') as {
  kiem: () => Promise<Array<{ file: string; cover: number; reason: string | null }>>;
};

describe('logo hệ sinh thái không còn nền ô', () => {
  it('mọi tệp public/eco nền trong suốt', async () => {
    const rows = await kiem();
    expect(rows.length).toBeGreaterThan(10);
    expect(rows.filter((r) => r.reason).map((r) => `${r.file}: ${r.reason}`)).toEqual([]);
  }, 30000);
});
