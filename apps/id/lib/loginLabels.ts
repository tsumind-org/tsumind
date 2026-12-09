/**
 * Nhãn cho "Đăng nhập gần đây" (UX3-a 5.3b, DB-08) và "Ứng dụng kết nối" (ST-06). Hàm thuần - có test.
 *
 * `method` là chuỗi `recordLogin` của auth-service ghi: `password`, `passkey`, `qr`, `oauth:<nhà cung cấp>`. Phương
 * thức lạ hiện mã thô thay vì biến mất (cùng nguyên tắc với nhãn của `SecurityEventList`).
 */
const METHODS: Record<string, string> = {
  password: 'Mật khẩu',
  passkey: 'Passkey',
  qr: 'Mã QR từ thiết bị khác',
  'oauth:github': 'GitHub',
  'oauth:google': 'Google',
};

export const loginMethodLabel = (method: string): string => METHODS[method] ?? method;

/** Tên quốc gia tiếng Việt từ mã ISO alpha-2 (`CF-IPCountry`). `XX`/`T1` (không rõ/Tor) và mã hỏng ⇒ null. */
export function countryLabel(code: string | null | undefined): string | null {
  if (!code || !/^[A-Z]{2}$/.test(code) || code === 'XX' || code === 'T1') return null;
  try {
    return new Intl.DisplayNames(['vi'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

const SCOPES: Record<string, string> = {
  openid: 'Danh tính',
  profile: 'Hồ sơ công khai',
  email: 'Địa chỉ email',
  offline_access: 'Truy cập khi bạn không mở ứng dụng',
};

/** Phạm vi OIDC ⇒ chữ người đọc được; phạm vi riêng của app (vd. `entitlements`) hiện mã thô. */
export const scopeLabel = (scope: string): string => SCOPES[scope] ?? scope;
