// Kho gói qua `tsumind.com/git/<kho>` (HD-0248). Máy người dùng đã thêm nguồn bằng địa chỉ này gọi lại nó mỗi lần cập
// nhật: mất luật là `scoop update` hỏng ở mọi máy, và không trang nào của site báo lỗi.
type Luat = { source: string; destination: string; permanent?: boolean };

// eslint-disable-next-line @typescript-eslint/no-require-imports
const cauHinh = require('../next.config.js');
const luat = async (): Promise<Luat[]> => (await cauHinh.redirects()) as Luat[];

describe('kho gói /git/*', () => {
  it('lượt gọi đầu của git tới đúng hai kho, tạm thời (đổi nơi chứa được)', async () => {
    const l = (await luat()).find((r) => r.source.endsWith('/info/refs'));
    expect(l).toEqual({
      source: '/git/:kho(scoop-bucket|homebrew-tap)/info/refs',
      destination: 'https://github.com/tsumind-org/:kho/info/refs',
      permanent: false,
    });
  });

  it('mở bằng trình duyệt thì về danh bạ app, không sang GitHub', async () => {
    const l = (await luat()).filter(
      (r) => r.source.startsWith('/git/') && !r.source.endsWith('/info/refs')
    );
    expect(l.map((r) => r.destination)).toEqual(['/apps']);
  });

  it('không luật nào khác chuyển người dùng sang GitHub', async () => {
    const l = (await luat()).filter((r) => /github/i.test(r.destination));
    expect(l).toHaveLength(1);
  });

  it('không chuyển tiếp giao thức git qua Worker: GitHub từ chối khoảng nửa số lượt (LO-0068)', async () => {
    const r = (await cauHinh.rewrites()) as Record<string, Luat[]>;
    const moi = Object.values(r).flat();
    expect(moi.filter((x) => x.source.startsWith('/git'))).toEqual([]);
  });
});
