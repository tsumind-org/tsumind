// Kho gói qua `tsumind.com/git/<kho>` (HD-0248). Máy người dùng đã thêm nguồn bằng địa chỉ này gọi lại nó mỗi lần cập
// nhật: mất luật là `scoop update` hỏng ở mọi máy, và không trang nào của site báo lỗi.
import { tieuDeGit, yeuCauGit } from '../lib/khoGit';

type Luat = { source: string; destination: string };

// eslint-disable-next-line @typescript-eslint/no-require-imports
const cauHinh = require('../next.config.js');
const chuyen = async (): Promise<Luat[]> => (await cauHinh.redirects()) as Luat[];
const vietLai = async (): Promise<Luat[]> => (await cauHinh.rewrites()).afterFiles as Luat[];

describe('kho gói /git/*', () => {
  it('giao thức git được chuyển TIẾP, không chuyển hướng (PowerShell 5.1 coi cảnh báo của git là lỗi)', async () => {
    expect((await vietLai()).filter((r) => r.source.startsWith('/git/'))).toEqual([
      { source: '/git/:kho/info/refs', destination: '/api/git/:kho/info/refs' },
      { source: '/git/:kho/git-upload-pack', destination: '/api/git/:kho/git-upload-pack' },
    ]);
  });

  it('mở bằng trình duyệt thì về danh bạ app; không luật nào chuyển người dùng sang GitHub', async () => {
    const l = await chuyen();
    expect(l.filter((r) => r.source.startsWith('/git/')).map((r) => r.destination)).toEqual([
      '/apps',
    ]);
    expect(l.filter((r) => /github/i.test(r.destination))).toEqual([]);
  });

  it('chỉ hai kho gói, chỉ đọc', () => {
    expect(yeuCauGit('GET', 'scoop-bucket', 'info/refs', 'git-upload-pack')?.url).toBe(
      'https://github.com/tsumind-org/scoop-bucket/info/refs?service=git-upload-pack'
    );
    expect(yeuCauGit('POST', 'homebrew-tap', 'git-upload-pack', undefined)?.url).toBe(
      'https://github.com/tsumind-org/homebrew-tap/git-upload-pack'
    );
    for (const [m, kho, duong, sv] of [
      ['GET', 'tsumind', 'info/refs', 'git-upload-pack'],
      ['GET', '../x', 'info/refs', 'git-upload-pack'],
      ['GET', 'scoop-bucket', 'info/refs', 'git-receive-pack'],
      ['GET', 'scoop-bucket', 'info/refs', undefined],
      ['GET', 'scoop-bucket', 'info/refs', ['git-upload-pack', 'x']],
      ['POST', 'scoop-bucket', 'git-receive-pack', undefined],
      ['POST', 'scoop-bucket', 'info/refs', 'git-upload-pack'],
    ] as const)
      expect(yeuCauGit(m, kho, duong, sv)).toBeNull();
  });

  it('không gửi cookie phiên hay Authorization sang nơi chứa kho', () => {
    const yc = yeuCauGit('POST', 'scoop-bucket', 'git-upload-pack', undefined)!;
    const h = tieuDeGit(
      {
        cookie: 'phien=bi-mat',
        authorization: 'Basic x',
        'x-forwarded-for': '1.2.3.4',
        'git-protocol': 'version=2',
        'content-encoding': 'gzip',
      },
      yc
    );
    expect(Object.keys(h).sort()).toEqual([
      'accept',
      'content-encoding',
      'content-type',
      'git-protocol',
      'user-agent',
    ]);
    expect(tieuDeGit({ 'git-protocol': 'a\r\nb: c' }, yc)).not.toHaveProperty('git-protocol');
  });
});
