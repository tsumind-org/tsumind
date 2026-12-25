// Giữ tệp là MODULE (xem searchHeader.test.ts).
export {};

import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Văn bản pháp lý phải khớp với thứ hệ thống THẬT SỰ làm.
 *
 * Bản 01/08/2026 của /terms và /privacy cam kết xác thực tài khoản bằng số điện
 * thoại (NĐ 147/2024, Đ23 k3 điểm e) trong khi schema không có trường nào để lưu
 * nó - một lời cam kết tuân thủ không ai thực hiện. Đổi 05/11/2026: site không
 * cung cấp mạng xã hội nên nghĩa vụ đó không áp dụng, và văn bản nói đúng thế.
 *
 * Test canh CẢ HAI chiều, vì cả hai đều là hỏng im lặng:
 *  - schema có trường điện thoại/định danh ⇒ văn bản phải khai việc thu nó;
 *  - schema không có ⇒ văn bản không được cam kết thu nó.
 * Mở lại tính năng cho người dùng đăng/trao đổi công khai (bình luận, diễn đàn,
 * tin nhắn) thì nghĩa vụ xác thực bật lại: xem docs/auth.md.
 */
const ROOT = join(__dirname, '..', '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

const userModel = (() => {
  const schema = read('packages/db/prisma/schema.prisma');
  const start = schema.indexOf('model User {');
  return schema.slice(start, schema.indexOf('\n}', start));
})();
const COLLECTS_PHONE = /^\s+(phone|phoneNumber|nationalId|citizenId)\w*\s/im.test(userModel);

const PAGES = ['apps/frontend-main/pages/terms.tsx', 'apps/frontend-main/pages/privacy.tsx'];
const PROMISES_PHONE =
  /xác thực tài\s+khoản bằng số điện\s+thoại|Dữ liệu xác thực:<\/strong> số điện thoại/;

describe('văn bản pháp lý khớp dữ liệu thật về xác thực tài khoản', () => {
  test.each(PAGES)('%s', (p) => {
    const src = read(p);
    if (COLLECTS_PHONE) {
      expect(src).toMatch(/số điện thoại/);
    } else {
      expect(src).not.toMatch(PROMISES_PHONE);
    }
  });

  test('schema hiện KHÔNG thu số điện thoại người dùng (đổi thì cập nhật văn bản + test này)', () => {
    expect(COLLECTS_PHONE).toBe(false);
  });
});

// NB1R: đích nhận dữ liệu cá nhân có trong mã thì /privacy phải nêu tên (ADR-0010).
describe('/privacy nêu tên bên nhận dữ liệu mà mã thật sự gọi', () => {
  const privacy = read('apps/frontend-main/pages/privacy.tsx');
  test.each([
    ['services/auth-service/src/mailer.ts', 'api.resend.com', 'Resend'],
    ['packages/observability/notify.js', 'api.telegram.org', 'Telegram'],
    ['packages/auth/src/turnstile.ts', 'challenges.cloudflare.com', 'Cloudflare'],
    ['render.yaml', 'region:', 'Render'],
    ['apps/frontend-main/lib/md.ts', 'youtube-nocookie.com', 'YouTube'],
    ['apps/frontend-main/lib/md.ts', 'player.vimeo.com', 'Vimeo'],
  ])('%s gọi %s: có tên %s', (tep, dich, ten) => {
    expect(read(tep)).toContain(dich);
    expect(privacy).toContain(`<strong>${ten}`);
  });
});

// Chưa có hồ sơ chứng minh thì không được viết như đã làm. Khi chủ dự án đã nộp hồ sơ hoặc ký hợp đồng riêng: sửa văn bản
// và test này cùng lúc.
describe('/privacy không cam kết điều chưa có hồ sơ', () => {
  const privacy = read('apps/frontend-main/pages/privacy.tsx').replace(/\s+/g, ' ');
  test.each([
    ['hợp đồng riêng với từng bên', /trên cơ sở hợp đồng|theo đúng chỉ dẫn của chúng tôi/],
    ['đã nộp hồ sơ chuyển dữ liệu', /chúng tôi (thực hiện đánh giá tác động|đã nộp)/],
  ])('%s', (_ten, mau) => {
    expect(privacy).not.toMatch(mau);
  });

  test('vẫn nêu nghĩa vụ 60 ngày và chỗ lọc cảnh báo có thật', () => {
    expect(privacy).toContain('trong thời hạn 60 ngày');
    expect(read('packages/observability/notify.js')).toContain("require('./redact')");
  });
});

// Mốc trong văn bản phải khớp mã và luật đang hiệu lực (Điều 5 NĐ 356/2025; 72 giờ là mốc của NĐ 13 đã hết hiệu lực).
describe('/privacy: thời hạn khớp mã và luật hiện hành', () => {
  const privacy = read('apps/frontend-main/pages/privacy.tsx').replace(/\s+/g, ' ');

  test('nhật ký bảo mật 90 ngày', () => {
    expect(read('services/auth-service/src/accountPurge.ts')).toContain(
      'SECURITY_EVENT_RETENTION_MS = 90 * 24 * 60 * 60 * 1000'
    );
    expect(privacy).toContain('nhật ký bảo mật của tài khoản được lưu 90 ngày');
    // Bảng ở mục Đăng nhập từng ghi lượt đăng nhập giữ 12 tháng, trái với mã (sửa 25/12/2026).
    expect(privacy).toMatch(
      /Nhật ký bảo mật của tài khoản: lượt đăng nhập[^<]*<\/td> <td>\(4\)<\/td> <td>90 ngày/
    );
    expect(read('services/auth-service/src/securityAudit.ts')).toContain('RETENTION_MONTHS = 12');
    expect(privacy).toMatch(
      /Nhật ký kiểm tra ứng dụng:[^<]*<\/td> <td>\(4\)<\/td> <td>Tối đa 12 tháng/
    );
  });

  test('nhật ký quản trị 24 tháng: văn bản, lệnh dọn và trigger cùng một mốc', () => {
    expect(read('services/auth-service/src/accountPurge.ts')).toContain(
      'ADMIN_AUDIT_RETENTION_MS = 730 * 24 * 60 * 60 * 1000'
    );
    expect(
      read('packages/db/prisma/migrations/20261225120000_dong_y_va_han_nhat_ky/migration.sql')
    ).toContain("interval '730 days'");
    expect(privacy).toContain('nhật ký thao tác của quản trị viên');
    expect(privacy).toContain('được lưu 24 tháng để làm bằng chứng');
    expect(privacy).not.toContain('lưu lâu dài');
  });

  test('phản hồi 02 ngày làm việc, thực hiện 10, 15, 20 ngày', () => {
    expect(privacy).not.toContain('72 giờ');
    for (const moc of ['trong 02 ngày làm việc', '10 ngày:', '15 ngày:', '20 ngày:']) {
      expect(privacy).toContain(moc);
    }
  });
});
