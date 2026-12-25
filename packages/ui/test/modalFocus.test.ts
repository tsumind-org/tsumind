import { readFileSync } from 'fs';
import { join } from 'path';

/*
 * Sự cố 25/12/2026: gõ OTP trong hộp "Xác thực lại" (id., console.) thì sau mỗi ký tự con trỏ bị kéo khỏi ô nhập.
 * Nguyên nhân: effect quản lý focus của `Modal` phụ thuộc `onClose`, mà nơi gọi truyền hàm mới ở mỗi lần vẽ.
 * Hành vi thật được canh ở e2e/tests/totp-setup.spec.js; test này chặn nguyên nhân quay lại ở mọi hộp dùng chung.
 */
const read = (p: string) => readFileSync(join(__dirname, '..', 'src', p), 'utf8');

describe('hộp thoại không giành focus khi trang vẽ lại', () => {
  it.each(['components/Modal.tsx', 'lib/useFocusTrap.ts'])(
    '%s: effect không phụ thuộc onClose',
    (p) => {
      const src = read(p);
      expect(src).toMatch(/closeRef\.current = onClose/);
      expect(src).not.toMatch(/\}, \[[^\]]*onClose[^\]]*\]\)/);
    }
  );

  it('Modal đưa con trỏ vào ô mã dùng một lần khi mở', () => {
    expect(read('components/Modal.tsx')).toContain('input[autocomplete="one-time-code"]');
  });
});
