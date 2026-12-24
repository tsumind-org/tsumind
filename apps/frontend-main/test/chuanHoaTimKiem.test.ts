// Chuẩn hoá tiếng Việt của ô tìm ở /apps (trước nằm trong test đăng bài của content-service).
import { viNormalizeText } from '@tsumind/search';

test('bỏ dấu, xử lý đ/Đ', () => {
  expect(viNormalizeText('Đường phố Hà Nội')).toBe('duong pho ha noi');
  expect(viNormalizeText('tương tác')).toBe('tuong tac');
});

test('NFC và NFD cho cùng kết quả; chuỗi trắng ⇒ rỗng', () => {
  expect(viNormalizeText('việt'.normalize('NFD'))).toBe(viNormalizeText('việt'.normalize('NFC')));
  expect(viNormalizeText('   ')).toBe('');
});
