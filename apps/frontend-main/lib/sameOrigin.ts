/**
 * Lớp chống CSRF của BFF (SEC-04): lượt GHI bằng cookie phiên phải đến từ chính trang đang phục vụ. Cookie phiên mang
 * `Domain=.tsumind.com` và `SameSite=Lax`, nên trang ở tên miền con khác vẫn là "same-site" - chặn ở đây, không dựa
 * vào cookie. Không có cả `Sec-Fetch-Site` lẫn `Origin` ⇒ từ chối (trình duyệt luôn gửi `Origin` cho
 * POST/PUT/PATCH/DELETE). Đường gọi bằng Bearer (app cài trên máy) không dùng cookie nên không đi qua hàm này.
 */
export function isSameOrigin(h: Record<string, string | string[] | undefined>): boolean {
  const site = h['sec-fetch-site'];
  if (typeof site === 'string') return site === 'same-origin';
  const origin = h.origin;
  if (typeof origin !== 'string' || typeof h.host !== 'string') return false;
  try {
    return new URL(origin).host === h.host;
  } catch {
    return false;
  }
}

export const CROSS_ORIGIN_ERROR = 'Sai nguồn gốc yêu cầu';
