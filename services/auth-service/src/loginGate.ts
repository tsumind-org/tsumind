/**
 * Ai còn đăng nhập được bằng mật khẩu (chủ dự án chốt 24/12/2026): CHỈ tài khoản chủ sở hữu (OWNER), làm lối vào khẩn cấp
 * khi Google/GitHub hỏng. Mọi tài khoản khác vào bằng Google, GitHub hoặc passkey; không còn đường đăng ký bằng mật khẩu.
 *
 * Quyết ở MÁY CHỦ theo `User.role` trong DB. Giao diện chỉ ẩn ô mật khẩu cho gọn, không phải lớp bảo vệ.
 *
 * `DEV_PASSWORD_LOGIN_ALL=1` mở lại cho tài khoản dev/E2E (alice, bob - máy dev không có khoá Google/GitHub). Biến này
 * KHÔNG có tác dụng khi `NODE_ENV=production`: giá trị dev từng lọt vào bản production (16/08/2026).
 */
export function passwordLoginAllowed(role: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (role === 'OWNER') return true
  return env.NODE_ENV !== 'production' && env.DEV_PASSWORD_LOGIN_ALL === '1'
}

/**
 * Tài khoản do OWNER cấp (chưa ai đăng nhập) chỉ tự nhận được trong 7 ngày kể từ lúc cấp. Không có hạn thì một lời mời gõ
 * nhầm email hoặc bị quên là một lối vào có quyền, mở vô thời hạn cho ai cầm được hộp thư đó. Cấp lại: xoá rồi tạo mới.
 */
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000

export function inviteExpired(createdAt: Date, now: number = Date.now()): boolean {
  return now - createdAt.getTime() > INVITE_TTL_MS
}

/** Tài khoản có mật khẩu DÙNG ĐƯỢC. Băm còn sót ở tài khoản thường không tính là một lối vào. */
export function passwordUsable(u: { role: string; passwordHash: string | null }): boolean {
  return !!u.passwordHash && passwordLoginAllowed(u.role)
}
