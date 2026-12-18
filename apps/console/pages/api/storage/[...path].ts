// Proxy của trạm điều hành tới storage-service (UX3-e): xin URL PUT ảnh, xác nhận ảnh đã tải, liệt kê ảnh của tôi.
// Cùng khuôn với proxy content: khẳng định danh tính vùng `console`, JWT Cloudflare Access chuyển tiếp, lượt ghi cùng
// origin. Danh sách trắng ĐƯỜNG DẪN (không chỉ nhánh đầu): `/api/upload` thô (ADMIN+) cố ý KHÔNG mở ở đây.
import type { NextApiRequest, NextApiResponse } from 'next';

import {
  STORAGE,
  accessForwardHeaders,
  catchAllSegments,
  consoleIdentityHeaders,
  internalHeaders,
  isSameOrigin,
  queryStringOf,
  readSessionToken,
  upstreamPath,
} from '../../../lib/server';

/** `phương thức + đường dẫn` được phép. */
export const CONSOLE_STORAGE_ROUTES = new Set([
  'POST presign',
  'POST presign/confirm',
  'GET files',
]);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const method = req.method || 'GET';
  const parts = catchAllSegments(req.query.path);
  const path = upstreamPath(parts);
  if (path === null) return res.status(400).json({ error: 'Đường dẫn không hợp lệ' });
  if (!CONSOLE_STORAGE_ROUTES.has(`${method} ${path}`)) {
    return res.status(404).json({ error: 'Không tìm thấy' });
  }
  if (method !== 'GET' && !isSameOrigin(req.headers)) {
    return res.status(403).json({ error: 'Sai nguồn gốc yêu cầu' });
  }
  const token = await readSessionToken(req);
  if (!token) return res.status(401).json({ error: 'Bạn cần đăng nhập' });

  const url = `${STORAGE}/api/${path}${queryStringOf(req.url)}`;
  try {
    const upstream = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders(method, url),
        ...accessForwardHeaders(req.headers),
        ...(await consoleIdentityHeaders(token)),
      },
      body: method === 'GET' ? undefined : JSON.stringify(req.body || {}),
    });
    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch (e) {
    console.error('[console] proxy storage lỗi:', e instanceof Error ? e.message : e);
    return res.status(502).json({ error: 'Không kết nối được storage-service' });
  }
}
