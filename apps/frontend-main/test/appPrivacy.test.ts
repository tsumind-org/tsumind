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
    'không có tài khoản và không thống kê',
    'Android Keystore',
    'gỡ ứng dụng để xoá tất cả',
    'danh sách phiên bản từ tsumind.com',
    'Bản Google Play không có quyền này',
    'OPERATOR.privacyEmail',
  ])
    expect(p).toContain(y);
});

test('/privacy/compass còn đó và có trong sitemap', () => {
  expect(existsSync(join(APP, 'pages/privacy/compass.tsx'))).toBe(true);
  expect(read('pages/sitemap.xml.ts')).toContain("path: '/privacy/compass'");
});

test('đủ các ý mà tờ khai An toàn dữ liệu của La bàn dựa vào (XD-0105)', () => {
  const p = read('pages/privacy/compass.tsx');
  for (const y of [
    'không có tài khoản, không thống kê sử dụng và không giám sát',
    'Android Keystore',
    'Gỡ ứng dụng cũng xoá toàn bộ dữ liệu',
    'máy chủ bản đồ riêng của chúng tôi, thuộc tsumind.com',
    'thấy địa chỉ IP của bạn, vùng bản đồ được yêu cầu',
    'không lưu nhật ký các yêu cầu này',
    'máy chủ bản đồ biết vị trí gần đúng của vùng đó',
    'không nhận toạ độ chính xác hay điểm mốc của bạn',
    'theo thời hạn của họ',
    'từ 0.1.0-beta.5 đến 0.1.0-beta.17 có gửi',
    'Hình chỉ hiển thị trên màn hình',
    'OPERATOR.privacyEmail',
  ])
    expect(p).toContain(y);
});

test('/privacy/hop-nhat-hinh-tron còn đó, có trong sitemap và được /privacy dẫn tới', () => {
  expect(existsSync(join(APP, 'pages/privacy/hop-nhat-hinh-tron.tsx'))).toBe(true);
  expect(read('pages/sitemap.xml.ts')).toContain("path: '/privacy/hop-nhat-hinh-tron'");
  expect(read('pages/privacy.tsx')).toContain('href="/privacy/hop-nhat-hinh-tron"');
});

test('đủ các ý mà màn hình xin quyền Google của Hợp Nhất Hình Tròn dựa vào (ADR-0070, ADR-0072)', () => {
  const p = read('pages/privacy/hop-nhat-hinh-tron.tsx');
  for (const y of [
    'Đăng nhập là tuỳ chọn',
    'trò chơi không gọi tới Google',
    '<code>drive.appdata</code>',
    'không xin email, tên hay ảnh',
    'TsuMIND không có máy chủ nhận dữ liệu này và không xem được',
    'Xoá bản sao lưu trên Drive:',
    'Ngắt kết nối Google:',
    'Xoá dữ liệu trên máy này:',
    'https://myaccount.google.com/connections',
    'https://developers.google.com/terms/api-services-user-data-policy',
    'including the Limited Use requirements',
    'OPERATOR.privacyEmail',
  ])
    expect(p).toContain(y);
});
