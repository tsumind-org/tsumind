import { Readable } from 'stream';
import type { ReadableStream as NodeWebStream } from 'stream/web';
import type { NextApiRequest, NextApiResponse } from 'next';
import { tieuDeGit, yeuCauGit } from '../../../../lib/khoGit';

// Kho gói qua `tsumind.com/git/<kho>` (rewrite ở next.config.js) - xem lib/khoGit.ts.
export const config = { api: { bodyParser: false, responseLimit: false } };

/** Thân yêu cầu của `git fetch` chỉ là danh sách mã commit - vài KB; trần này chặn dùng làm đường tải nhờ. */
const TRAN_THAN = 1024 * 1024;

async function docThan(req: NextApiRequest): Promise<Buffer | null> {
  const manh: Buffer[] = [];
  let tong = 0;
  for await (const m of req) {
    const b = Buffer.from(m as Uint8Array);
    tong += b.length;
    if (tong > TRAN_THAN) return null;
    manh.push(b);
  }
  return Buffer.concat(manh);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { kho, duong, service } = req.query;
  const yc = yeuCauGit(
    req.method,
    String(kho),
    Array.isArray(duong) ? duong.join('/') : String(duong),
    service
  );
  if (!yc) return res.status(404).send('Not found');

  const than = yc.method === 'POST' ? await docThan(req) : undefined;
  if (than === null) return res.status(413).end();

  const tra = await fetch(yc.url, {
    method: yc.method,
    headers: tieuDeGit(req.headers, yc),
    body: than ? new Uint8Array(than) : undefined,
    redirect: 'follow',
    // Trần cho cả lượt tải, tính cho mạng chậm (kho Scoop khoảng 1,3 MB).
    signal: AbortSignal.timeout(180_000),
  }).catch(() => null);

  if (!tra?.ok || !tra.body) {
    // Nơi chứa kho từ chối (vd. giới hạn lượt theo IP dùng chung): lượt gọi đầu cho git tự đi thẳng, còn hơn hỏng hẳn.
    if (yc.method === 'GET') return res.redirect(307, yc.url);
    return res.status(502).end();
  }

  res.status(200);
  res.setHeader('Content-Type', yc.accept);
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex');
  await new Promise<void>((xong) => {
    const dong = Readable.fromWeb(tra.body as unknown as NodeWebStream);
    // Đứt giữa chừng: huỷ kết nối để git báo lỗi, không kết thúc êm như thể đã đủ dữ liệu.
    dong.on('error', () => res.destroy());
    res.on('close', () => {
      dong.destroy();
      xong();
    });
    dong.pipe(res);
  });
}
