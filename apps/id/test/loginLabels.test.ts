import { countryLabel, loginMethodLabel, scopeLabel } from '../lib/loginLabels';

describe('loginLabels (UX3-a 5.3b)', () => {
  test('phương thức đăng nhập: mã đã biết có nhãn, mã lạ hiện thô', () => {
    expect(loginMethodLabel('password')).toBe('Mật khẩu');
    expect(loginMethodLabel('oauth:github')).toBe('GitHub');
    expect(loginMethodLabel('oauth:apple')).toBe('oauth:apple');
  });

  test('quốc gia: mã ISO ⇒ tên; XX/T1/mã hỏng/null ⇒ null', () => {
    expect(countryLabel('VN')).toBeTruthy();
    expect(countryLabel('VN')).not.toBe('VN');
    for (const bad of ['XX', 'T1', 'vn', 'VNM', '', null, undefined]) {
      expect(countryLabel(bad)).toBeNull();
    }
  });

  test('phạm vi: chuẩn OIDC có nhãn, phạm vi riêng hiện thô', () => {
    expect(scopeLabel('email')).toBe('Địa chỉ email');
    expect(scopeLabel('entitlements')).toBe('entitlements');
  });
});
