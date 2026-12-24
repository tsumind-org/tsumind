// Lượt bấm đồng ý Điều khoản và Chính sách quyền riêng tư, từ trang đăng nhập tới lúc đăng nhập thành công.
//
// Lúc bấm thì chưa biết là tài khoản nào, và Google/GitHub đưa trình duyệt đi rồi về (có thể về tsumind.com chứ không về
// cổng), nên lượt bấm nằm trong cookie ngắn hạn. NextAuth (`events.signIn`) đọc nó, ghi vào auth-service rồi xoá, để
// người kế tiếp trên cùng máy không bị tính là đã đồng ý.
import { MAIN_URL } from '@tsumind/ui';

import { PRIVACY_DOC_DATES, TERMS_DOC_DATES } from './legal';

export const CONSENT_COOKIE = 'tsu-consent';
/** Đủ cho một lượt đăng nhập ở nhà cung cấp hoặc quét mã QR. */
export const CONSENT_MAX_AGE = 30 * 60;

export type ConsentVersions = { termsVersion: string; privacyVersion: string };

/** `25/12/2026` ⇒ `2026-12-25`. */
export const docVersion = (dmy: string): string => dmy.split('/').reverse().join('-');

export const currentConsent = (): ConsentVersions => ({
  termsVersion: docVersion(TERMS_DOC_DATES.updated),
  privacyVersion: docVersion(PRIVACY_DOC_DATES.updated),
});

export function parseConsentCookie(raw: string | undefined): ConsentVersions | null {
  const m = /^(\d{4}-\d{2}-\d{2})\.(\d{4}-\d{2}-\d{2})$/.exec(raw ?? '');
  return m ? { termsVersion: m[1] as string, privacyVersion: m[2] as string } : null;
}

/** Cookie dùng chung cho cổng `id.` và tsumind.com; host nằm ngoài tên miền chính thì không khai Domain. */
export function consentCookie(
  value: string,
  maxAge: number,
  host: string,
  secure: boolean
): string {
  const root = new URL(MAIN_URL).hostname;
  const name = host.split(':')[0] ?? '';
  const domain = name === root || name.endsWith(`.${root}`) ? `; Domain=${root}` : '';
  return `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${domain}${secure ? '; Secure' : ''}`;
}

/** Gọi ở trình duyệt đúng lúc người dùng bấm lối vào sau khi đã đồng ý. */
export function rememberConsent(): void {
  const { termsVersion, privacyVersion } = currentConsent();
  document.cookie = consentCookie(
    `${termsVersion}.${privacyVersion}`,
    CONSENT_MAX_AGE,
    window.location.host,
    window.location.protocol === 'https:'
  );
}
