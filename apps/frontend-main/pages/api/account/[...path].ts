// Proxy CÓ PHIÊN tới auth-service - quản lý bảo mật của chính tài khoản mình.
//
// Tách khỏi pages/api/identity/[...path].ts một cách CÓ CHỦ ĐÍCH: hai tệp, hai
// mức bảo vệ. Tệp kia phục vụ người chưa đăng nhập (đăng ký, quên mật khẩu);
// tệp này đòi phiên hợp lệ và ký khẳng định danh tính gửi xuống.
//
// Gộp chung rồi rẽ nhánh bên trong là cách để một ngày nào đó thêm nhầm một
// route vào nhánh sai - và không có gì báo lỗi.
import type { NextApiRequest, NextApiResponse } from 'next';

import { callerHeaders } from '../../../lib/clientIp';
import { IDENTITY, internalHeaders } from '../../../lib/services';
import { catchAllSegments, identityHeaders } from '../../../lib/identity';
import { CROSS_ORIGIN_ERROR, isSameOrigin } from '../../../lib/sameOrigin';
import { readSessionToken } from '../../../lib/sessionCookie';

const ALLOWED = new Set([
  // Hồ sơ của chính mình. `profile/get` là POST chứ không phải GET để đi chung
  // một khuôn với cả tệp này - proxy chỉ nhận POST, và mở thêm một phương thức
  // nữa ở đây là mở thêm một nhánh phải nhớ kiểm.
  'profile/get',
  'profile/update',
  'password/change',
  // Gửi lại email xác minh + yêu cầu đổi email (đòi mật khẩu). Xác nhận đổi email
  // đi qua proxy CÔNG KHAI (confirm-email-change) vì lúc bấm liên kết có thể chưa
  // đăng nhập.
  'verify/resend',
  // Xác minh bằng MÃ SỐ. Hai nhánh riêng vì chúng làm hai việc khác nhau và
  // chịu hai chính sách chặn khác nhau - gộp thành một endpoint thì chặn tần
  // suất gửi sẽ vô tình chặn luôn việc gõ mã, và người gõ sai một lần phải chờ
  // cả phút mới gõ lại được.
  'verify/code/send',
  'verify/code/confirm',
  'email/change',
  // Nhật ký bảo mật của CHÍNH MÌNH (bản xuyên tài khoản chỉ có ở proxy của trạm điều hành).
  'security/events',
  'security/revoke-all',
  // P1.1 thẻ "Mức an toàn" của /settings/security.
  'security/posture',
  // UX3-a 5.3b: đăng nhập gần đây (/settings/sessions) + app OIDC đã cấp quyền (/settings/connected).
  'security/logins',
  'security/connected',
  'security/connected/revoke',
  // Vòng đời tài khoản tự phục vụ (đòi mật khẩu).
  'account/deactivate',
  'account/delete',
  // Tải dữ liệu của mình (cùng mức xác nhận với xoá).
  'account/export',
  'totp/setup',
  'totp/confirm',
  'totp/disable',
  // P1.3: tạo lại mã dự phòng (đòi step-up ở auth-service).
  'totp/backup-codes',
  // Xác thực lại (step-up, G7): đổi mã TOTP lấy token 5 phút cho thao tác nguy
  // hiểm của chính tài khoản mình (trạm điều hành có đường step-up riêng).
  'step-up',
  'passkey/register-options',
  'passkey/register-verify',
  'passkey/list',
  'passkey/delete',
  // STD43: tài khoản liên kết. `oauth/link` CỐ Ý không có ở đây - chỉ callback OAuth của
  // next-auth gọi (sau khi nhà cung cấp xác thực), trình duyệt không được tự khai id.
  'oauth/list',
  'oauth/unlink',
  // ACC1: kiểm step-up trước khi rời trang sang nhà cung cấp để liên kết.
  'oauth/link-check',
  // KHÔNG có `useradmin/*`, `alias/*` (CP3): thao tác điều hành chỉ đi qua proxy của
  // `apps/console`; backend cũng từ chối khẳng định vùng công khai ở các route đó.
]);

// Hồ sơ công khai vừa bật/tắt/sửa ⇒ dựng lại NGAY `/people/<username>` và `/gioi-thieu` (ISR 1 giờ). Trước 14/12/2026
// chủ dự án bật hồ sơ xong vẫn thấy 404 + danh sách rỗng tới một giờ, vì bản 404 dựng trước đó nằm trong cache.
// `username` lấy từ phản hồi auth-service (đọc DB), KHÔNG từ body người gửi. Lỗi dựng lại không làm hỏng lượt lưu:
// trang vẫn tự dựng lại theo nhịp ISR.
const USERNAME_RE = /^[A-Za-z0-9_.-]{1,64}$/;
export async function revalidateProfile(
  res: Pick<NextApiResponse, 'revalidate'>,
  data: { username?: unknown; affectsPublicProfile?: unknown }
): Promise<void> {
  // Hồ sơ không công khai trước lẫn sau lượt lưu ⇒ trang công khai không đổi, không dựng lại (tiết kiệm Neon).
  if (data.affectsPublicProfile !== true) return;
  const username = typeof data.username === 'string' ? data.username : '';
  if (!USERNAME_RE.test(username)) return;
  await Promise.allSettled([res.revalidate(`/people/${username}`), res.revalidate('/gioi-thieu')]);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }

  if (!isSameOrigin(req.headers)) return res.status(403).json({ error: CROSS_ORIGIN_ERROR });

  const parts = catchAllSegments(req.query.path);
  const action = parts.join('/');
  // Trần độ dài là lớp chặn THỨ HAI, sau danh sách trắng. Nó không thừa: nó
  // chặn mọi đường dẫn lạ TRƯỚC khi chuỗi được ghép, nên một lỗi ghép chuỗi ở
  // trên không biến thành đường đi tới nhánh sâu hơn của auth-service.
  // Nới từ 2 lên 3 cho `verify/code/{send,confirm}` (26/08/2026) - nới đúng một
  // nấc, không bỏ hẳn.
  if (parts.length > 3 || !ALLOWED.has(action)) {
    return res.status(404).json({ error: 'Không tìm thấy' });
  }

  const token = await readSessionToken(req);
  if (!token) return res.status(401).json({ error: 'Bạn cần đăng nhập' });

  try {
    const upstream = await fetch(`${IDENTITY}/api/identity/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders('POST', `${IDENTITY}/api/identity/${action}`),
        ...callerHeaders(req),
        ...(await identityHeaders(token)),
      },
      body: JSON.stringify(req.body || {}),
    });
    // Tệp dữ liệu có thể nặng vài MB: chuyển nguyên văn, không phân tích rồi dựng lại (giới hạn CPU của Worker). Đứt giữa
    // chừng thì `text()` ném và rơi xuống 502, không thành tệp rỗng mang mã 200.
    if (action === 'account/export') {
      const raw = await upstream.text();
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(upstream.status).send(raw);
    }
    const data = await upstream.json().catch(() => ({}));
    if (action === 'profile/update' && upstream.ok) await revalidateProfile(res, data);
    return res.status(upstream.status).json(data);
  } catch (e) {
    return res.status(502).json({ error: 'Không kết nối được dịch vụ xác thực' });
  }
}
