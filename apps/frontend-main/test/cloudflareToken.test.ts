// Chọn + kiểm token Cloudflare cho deploy (`scripts/cloudflare-token.js`, ADR-0003 bộ quy ước, phiếu TK1-ADR3).
// Không cần mạng: fetch được thay bằng bản giả. Sống ở đây để chạy trong CI cùng bộ test frontend-main.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';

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
  expect(chayLaiQuaKho(['node', '/x/deploy.js', 'deploy', '--app', 'id'], chay, {})).toBe(3);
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
    { stdio: 'inherit', env: { TSU_KV_DA_CHAY_LAI: '1' } }
  );
});

test('kho không gọi được hoặc bị tín hiệu dừng ⇒ mã lỗi, không lùi về đường khác', () => {
  const loi = jest.spyOn(console, 'error').mockImplementation(() => {});
  expect(chayLaiQuaKho([], () => ({ error: { code: 'ENOENT' }, status: null }), {})).toBe(1);
  expect(chayLaiQuaKho([], () => ({ status: null }), {})).toBe(1);
  // Đã chạy lại một lần mà vẫn thiếu token ⇒ dừng, không gọi kho nữa.
  const chay = jest.fn();
  expect(chayLaiQuaKho([], chay, { TSU_KV_DA_CHAY_LAI: '1' })).toBe(1);
  expect(chay).not.toHaveBeenCalled();
  loi.mockRestore();
});

test.each([
  'cloudflare-token.js',
  'deploy-frontend.js',
  'token-kho.sh',
  'console-env-sync.sh',
  'xoay-bi-mat.sh',
  'xoay-neon-api-key.sh',
  'xoay-khoa-phat-hanh.sh',
  'chuyen-khoa-ban-ke.sh',
  'bi-mat-nang-ban-ke.sh',
])('%s: mã không đọc tệp token trên máy', (ten) => {
  const src = fs
    .readFileSync(path.join(path.dirname(MODULE), ten), 'utf8')
    .split('\n')
    .filter((d) => !/^\s*(\/\/|#)/.test(d))
    .join('\n');
  expect(src).not.toMatch(/(cloudflare|render|neon|versions-raise)[\w-]*\.env\b|wrangler-tsudev/); // TMNC-EXCEPTION: canh đường OAuth cũ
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

// Chạy thật `token-kho.sh` với `tsu-kv` giả: bó thiếu token thì dừng sau một lượt, sai tài khoản thì không chạy tiếp.
test('token-kho.sh: chạy lại đúng một lần, giữ tham số, chặn tài khoản khác', () => {
  const goc = fs.mkdtempSync(path.join(os.tmpdir(), 'token-kho-'));
  const ghi = (ten: string, nd: string) =>
    fs.writeFileSync(path.join(goc, ten), `#!/usr/bin/env bash\n${nd}\n`, { mode: 0o755 });
  fs.mkdirSync(path.join(goc, 'scripts'));
  fs.copyFileSync(
    path.join(path.dirname(MODULE), 'token-kho.sh'),
    path.join(goc, 'scripts/token-kho.sh')
  );
  ghi(
    'scripts/thu.sh',
    'set -euo pipefail\nKHO_BO="a b" KHO_BIEN="CLOUDFLARE_API_TOKEN"\n. "$(dirname "$0")/token-kho.sh"\necho "xong $*"'
  );
  ghi('tsu-kv', 'echo goi >> dem; while [ "$1" != -- ]; do shift; done; shift; env $BIEN_GIA "$@"');
  const chay = (BIEN_GIA: string) => {
    fs.rmSync(path.join(goc, 'dem'), { force: true });
    const kq = spawnSync('bash', ['scripts/thu.sh', '--kiem', 'a b'], {
      cwd: goc,
      encoding: 'utf8',
      timeout: 10_000,
      env: { PATH: `${goc}:${process.env.PATH}`, BIEN_GIA } as unknown as NodeJS.ProcessEnv,
    });
    const lan = fs.readFileSync(path.join(goc, 'dem'), 'utf8').trim().split('\n').length;
    return { ma: kq.status, ra: kq.stdout.trim(), lan };
  };
  expect(chay(`CLOUDFLARE_API_TOKEN=gia CLOUDFLARE_ACCOUNT_ID=${GHIM}`)).toEqual({
    ma: 0,
    ra: 'xong --kiem a b',
    lan: 1,
  });
  expect(chay(`CLOUDFLARE_ACCOUNT_ID=${GHIM}`)).toEqual({ ma: 1, ra: '', lan: 1 });
  expect(chay(`CLOUDFLARE_API_TOKEN=gia CLOUDFLARE_ACCOUNT_ID=${KHAC}`)).toEqual({
    ma: 1,
    ra: '',
    lan: 1,
  });
  fs.rmSync(goc, { recursive: true });
});
