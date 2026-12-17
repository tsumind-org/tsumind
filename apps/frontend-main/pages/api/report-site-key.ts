import type { NextApiRequest, NextApiResponse } from 'next';

// Site key Turnstile CÔNG KHAI, đọc LÚC CHẠY từ biến Worker `TURNSTILE_SITE_KEY` (cùng cách `apps/id`).
// Chưa đặt ⇒ `null` ⇒ widget không vẽ; service khi đó cũng bỏ qua kiểm nếu thiếu `TURNSTILE_SECRET_KEY`.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Chỉ hỗ trợ GET' });
  }
  res.setHeader('Cache-Control', 'public, max-age=300');
  return res.json({ siteKey: (process.env.TURNSTILE_SITE_KEY || '').trim() || null });
}
