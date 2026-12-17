// Dựng lại theo yêu cầu các trang ISR công khai (Phase NEON-HM). Người gọi DUY NHẤT: BFF của Worker console sau
// một lượt ghi nội dung thành công (apps/console/lib/revalidate.ts). Hợp đồng + lý do: lib/revalidate.ts.
//
// - Thiếu `REVALIDATE_SECRET` ⇒ 503 (fail closed, không bao giờ mở endpoint không chữ ký).
// - Đường ngoài danh sách trắng / quá trần ⇒ 400 TRƯỚC khi kiểm chữ ký (không tốn HMAC cho rác).
// - Sai chữ ký / quá hạn ⇒ 401. Không có đường nào tới backend trước bước này.
// - Một trang dựng lỗi KHÔNG làm hỏng trang khác; lượt dựng lỗi không ghi đè bản cache tốt (lib/isr.ts).
import type { NextApiRequest, NextApiResponse } from 'next';

import {
  REVALIDATE_HEADER,
  isSlugPath,
  parsePaths,
  readRevalidateSecret,
  verifyRevalidate,
} from '../../lib/revalidate';

/** Host phục vụ trang công khai - khoá của lớp cache 404 là `origin + pathname` (lib/slug404Cache.ts). */
const PUBLIC_ORIGINS = ['https://tsumind.com', 'https://www.tsumind.com'];

type CacheDeleter = { delete(key: Request): Promise<boolean> };

/**
 * Bài mới đăng trùng một slug từng 404 ⇒ xoá bản 404 đã cache. Cache API chỉ xoá ở trung tâm Cloudflare đang
 * chạy lượt này (service binding chạy cùng trung tâm với console, tức gần người đăng); nơi khác hết hạn theo
 * 7 ngày hoặc purge theo URL (runbook docs/free-tier.md). Xoá qua service binding: chờ đo lần đầu trên production
 * (Cache API gắn theo zone; cùng zone `tsumind.com` nên dự kiến có tác dụng).
 */
export async function dropSlug404(paths: readonly string[], cache: CacheDeleter | undefined) {
  if (!cache) return;
  const keys = paths
    .filter(isSlugPath)
    .flatMap((p) => PUBLIC_ORIGINS.map((o) => new Request(o + p, { method: 'GET' })));
  await Promise.allSettled(keys.map((k) => cache.delete(k)));
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }
  res.setHeader('Cache-Control', 'no-store');
  const secret = readRevalidateSecret(process.env);
  if (!secret) return res.status(503).json({ error: 'Chưa cấu hình dựng lại theo yêu cầu' });

  const paths = parsePaths((req.body as { paths?: unknown } | undefined)?.paths);
  if (!paths) return res.status(400).json({ error: 'Danh sách đường không hợp lệ' });
  if (!verifyRevalidate(secret, req.headers[REVALIDATE_HEADER], paths)) {
    return res.status(401).json({ error: 'Chữ ký không hợp lệ' });
  }

  const cache = (globalThis as { caches?: { default?: CacheDeleter } }).caches?.default;
  await dropSlug404(paths, cache);

  const revalidated: string[] = [];
  const failed: string[] = [];
  // Tuần tự: mỗi trang là một lượt gọi backend; song song 16 trang dồn vào Render free cùng lúc.
  for (const p of paths) {
    try {
      await res.revalidate(p);
      revalidated.push(p);
    } catch (e) {
      failed.push(p);
      console.error(`[revalidate] ${p}:`, e instanceof Error ? e.message : e);
    }
  }
  // 200 kể cả khi có trang lỗi: slug vừa gỡ dựng ra `notFound` và Next báo "Invalid response 404" dù bản 200
  // cũ đã bị xoá khỏi cache (đúng kết quả mong muốn). `failed` để người gọi ghi log, không để thử lại.
  return res.status(200).json({ revalidated, failed });
}
