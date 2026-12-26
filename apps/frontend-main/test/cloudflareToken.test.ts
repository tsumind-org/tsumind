// Chọn + kiểm token Cloudflare cho deploy (`scripts/cloudflare-token.js`, ADR-0003 bộ quy ước, phiếu TK1-ADR3).
// Không cần mạng: fetch được thay bằng bản giả. Sống ở đây để chạy trong CI cùng bộ test frontend-main.
import fs from 'fs';
import path from 'path';

const MODULE = path.join(__dirname, '../../../scripts/cloudflare-token.js');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chonToken, kiemToken, chayLaiQuaKho, CAN } = require(MODULE);

const GHIM = '9541f44e84433a32b013ec31bae14848';
const KHAC = '098cc741000000000000000000000000';
const fetchGoc = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = fetchGoc;
});

test('token chỉ lấy từ môi trường; account khác ghim ⇒ ném; không có ⇒ null', () => {
  const CLOUDFLARE_API_TOKEN = 'test-token-not-real';
  expect(chonToken(GHIM, { CLOUDFLARE_API_TOKEN })).toBe(CLOUDFLARE_API_TOKEN);
  expect(chonToken(GHIM, { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: GHIM })).toBe(
    CLOUDFLARE_API_TOKEN
  );
  expect(() => chonToken(GHIM, { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: KHAC })).toThrow(
    /khác tài khoản ghim/
  );
  expect(chonToken(GHIM, {})).toBeNull();
});

test('chưa có token ⇒ chạy lại đúng lệnh dưới tsu-kv, giữ tham số và mã thoát', () => {
  const chay = jest.fn(() => ({ status: 3 }));
  expect(chayLaiQuaKho(['node', '/x/deploy.js', 'deploy', '--app', 'id'], chay)).toBe(3);
  expect(chay).toHaveBeenCalledWith(
    'tsu-kv',
    [
      '--tai-khoan',
      'may-agent-ghi',
      'chay',
      'cloudflare-tsumind-workers',
      '--',
      process.execPath,
      '/x/deploy.js',
      'deploy',
      '--app',
      'id',
    ],
    { stdio: 'inherit' }
  );
});

test('kho không gọi được hoặc bị tín hiệu dừng ⇒ mã lỗi, không lùi về đường khác', () => {
  const loi = jest.spyOn(console, 'error').mockImplementation(() => {});
  expect(chayLaiQuaKho([], () => ({ error: { code: 'ENOENT' }, status: null }))).toBe(1);
  expect(chayLaiQuaKho([], () => ({ status: null }))).toBe(1);
  loi.mockRestore();
});

test('mã (bỏ chú thích) không đọc tệp token nào trên máy', () => {
  const src = fs
    .readFileSync(MODULE, 'utf8')
    .split('\n')
    .filter((d) => !d.trim().startsWith('//'))
    .join('\n');
  expect(src).not.toMatch(/readFile|require\('fs'\)|\.config\//);
});

function giaFetch(maTheoDuong: Record<string, number>) {
  globalThis.fetch = (async (url: string) => {
    const k = Object.keys(maTheoDuong).find((d) => url.includes(d));
    const status = (k && maTheoDuong[k]) || 200;
    return {
      status,
      ok: status < 400,
      json: async () => ({ success: status < 400, result: { status: 'active' } }),
    };
  }) as unknown as typeof fetch;
}

test('kiemToken: frontend-main cần r2; id/console chỉ cần scripts', async () => {
  expect(CAN['frontend-main']).toEqual(['scripts', 'r2']);
  giaFetch({ '/r2/': 403 });
  const fm = await kiemToken({ token: 't', account: GHIM, app: 'frontend-main' });
  expect(fm.ok).toBe(false);
  expect(fm.thieu).toEqual(['r2 (HTTP 403)']);
  expect((await kiemToken({ token: 't', account: GHIM, app: 'id' })).ok).toBe(true);
  giaFetch({ 'tokens/verify': 401 });
  expect((await kiemToken({ token: 't', account: GHIM, app: 'id' })).lyDo).toMatch(
    /không còn hiệu lực/
  );
});
