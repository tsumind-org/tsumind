/**
 * Gọi `/api/account/*` (proxy tới auth-service) cho các trang `/settings/*` - một bản thay cho bốn bản chép trong từng
 * trang trước UX3-a 5.3a.
 *
 * `status` được trả ra chứ không nuốt: 401 và "sai mật khẩu" là HAI chuyện khác nhau, và gộp chúng vào một thông điệp
 * đã khiến một sự cố phiên bị chẩn thành lỗi mật khẩu.
 */
export type ApiResult = { ok: boolean; status: number; data: Record<string, unknown> };

export const post = async (path: string, body?: unknown): Promise<ApiResult> => {
  const res = await fetch(`/api/account/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data: (data ?? {}) as Record<string, unknown> };
};

/**
 * Dịch lỗi thành câu người dùng đọc được - và KHÔNG nói dối: bản đầu gộp mọi lỗi lạ thành "Mật khẩu hiện tại không
 * đúng", nên khi phiên bị từ chối ở proxy (401) người dùng gõ lại mật khẩu ĐÚNG nhiều lần vô ích.
 */
export const SESSION_EXPIRED = 'Phiên đăng nhập không còn hợp lệ. Hãy đăng nhập lại rồi thử lại.';

export const saveError = (status: number): string =>
  status === 401 ? SESSION_EXPIRED : 'Không lưu được. Hãy thử lại.';

export const passwordError = (status: number, code: string, detail?: string): string => {
  if (code === 'no_password_set') {
    return 'Tài khoản này chưa từng đặt mật khẩu. Hãy dùng "Quên mật khẩu" để đặt lần đầu.';
  }
  if (code === 'weak_password') {
    return detail === 'breached'
      ? 'Mật khẩu này từng xuất hiện trong các vụ rò rỉ dữ liệu. Hãy chọn mật khẩu khác.'
      : 'Mật khẩu mới chưa đủ mạnh. Cần ít nhất 12 ký tự và không nằm trong danh sách phổ biến.';
  }
  // 401 có HAI nguồn: `invalid_credentials` là auth-service đã kiểm mật khẩu và từ chối; mọi 401 khác nghĩa là request
  // chưa bao giờ tới được chỗ kiểm mật khẩu.
  if (status === 401) {
    return code === 'invalid_credentials' ? 'Mật khẩu hiện tại không đúng.' : SESSION_EXPIRED;
  }
  return 'Không đổi được mật khẩu. Hãy thử lại.';
};

export type Msg = { kind: 'error' | 'ok'; text: string } | null;
