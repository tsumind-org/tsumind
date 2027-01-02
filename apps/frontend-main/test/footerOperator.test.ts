import { readFileSync } from 'fs';
import { join } from 'path';

import { OPERATOR } from '../lib/legal';

const footer = readFileSync(
  join(__dirname, '../../../packages/ui/src/components/SiteFooter.tsx'),
  'utf8'
);

// Chủ dự án chốt 02/01/2027: website chỉ ghi tên TsuMIND và hộp thư chung. Họ tên, mã số thuế, số điện thoại,
// địa chỉ của cá nhân không hiện ở chân trang hay trang pháp lý; thông tin tổ chức bổ sung khi có giấy đăng ký.
test('bên vận hành chỉ khai tên TsuMIND và ba hộp thư chung', () => {
  expect(Object.keys(OPERATOR).sort()).toEqual(['email', 'name', 'privacyEmail', 'securityEmail']);
  expect(OPERATOR.name).toBe('TsuMIND');
});

test('chân trang không có khối thông tin cá nhân', () => {
  expect(footer).not.toMatch(/Chủ sở hữu|Mã số thuế|Điện thoại|Địa chỉ|tel:/);
  expect(footer).not.toMatch(/\d{10}/);
  expect(footer).toContain('© TsuMIND');
});

test.each(['terms.tsx', 'privacy.tsx', 'security.tsx', 'gioi-thieu.tsx'])(
  '%s không dùng trường cá nhân của bên vận hành',
  (f) => {
    const src = readFileSync(join(__dirname, '..', 'pages', f), 'utf8');
    expect(src).not.toMatch(/OPERATOR\.(owner|legalName|address|phone|taxCode)/);
    expect(src).not.toMatch(/mã số thuế|điện thoại \{/i);
  }
);

test('chân trang không còn liên kết chính sách thanh toán (đã gỡ cùng Pro, ECO-e)', () => {
  expect(footer).not.toContain('/chinh-sach-thanh-toan');
});
