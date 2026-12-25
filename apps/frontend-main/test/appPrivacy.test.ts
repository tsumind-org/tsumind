import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

// `/privacy/<ma>` là địa chỉ khai trong hồ sơ cửa hàng và gắn cứng trong app: mất trang là hồ sơ bị từ chối (XD-0099).
const APP = join(__dirname, '..');
const read = (p: string) => readFileSync(join(APP, p), 'utf8').replace(/\s+/g, ' ');

test('/privacy/tsulich còn đó và có trong sitemap', () => {
  expect(existsSync(join(APP, 'pages/privacy/tsulich.tsx'))).toBe(true);
  expect(read('pages/sitemap.xml.ts')).toContain("path: '/privacy/tsulich'");
});

test('đủ các ý mà tờ khai An toàn dữ liệu của TsuLich dựa vào', () => {
  const p = read('pages/privacy/tsulich.tsx');
  for (const y of [
    'không thu thập và không chia sẻ dữ liệu cá nhân',
    'không có tài khoản, không quảng cáo và không thống kê',
    'Android Keystore',
    'gỡ ứng dụng để xoá tất cả',
    'danh sách phiên bản từ tsumind.com',
    'Bản Google Play không có quyền này',
    'OPERATOR.privacyEmail',
  ])
    expect(p).toContain(y);
});
