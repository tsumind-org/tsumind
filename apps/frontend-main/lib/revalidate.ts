/**
 * Dựng lại theo yêu cầu (Phase NEON-HM, 17/12/2026): đăng/sửa bài ở console ⇒ trang ISR công khai của
 * `tsumind.com` dựng lại NGAY, thay vì chờ nhịp 1 giờ (danh sách) / 24 giờ (slug) của `lib/isr.ts`.
 *
 * Vì sao cần một đường RIÊNG giữa hai Worker: mọi lượt ghi nội dung đi qua Worker console
 * (`console.tsumind.com`), còn bản ISR nằm ở incremental cache (R2) của Worker `tsumind`. `res.revalidate`
 * gọi trong console chỉ chạm cache (không có) của chính nó. Console vì thế gọi `POST /api/revalidate` của
 * Worker `tsumind` qua service binding, ký HMAC bằng `REVALIDATE_SECRET` (đặt ở CẢ HAI Worker).
 *
 * Không phải đường nâng quyền: endpoint chỉ nhận đường trong danh sách trắng dưới đây và chỉ làm một việc
 * là dựng lại trang từ dữ liệu trong DB - không nhận nội dung. Chữ ký chặn người ngoài dùng nó để đánh thức
 * Neon theo ý họ (đúng thứ Phase NEON-HM chống). Lượt dựng lại đi ngay sau lượt ghi, lúc Neon đang thức
 * vì chính lượt ghi đó ⇒ gần như không thêm CU-giờ.
 *
 * Tệp này dùng chung cho hai app (console nhập qua `../../frontend-main/lib/revalidate`).
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export const REVALIDATE_SECRET_ENV = 'REVALIDATE_SECRET';
export const REVALIDATE_HEADER = 'x-tsu-revalidate';
/** Bí mật ngắn hơn mức này coi như không đặt (fail closed: endpoint 503, console bỏ qua). */
export const REVALIDATE_SECRET_MIN_LEN = 32;
/** Chữ ký sống 5 phút. Phát lại trong cửa sổ đó chỉ dựng lại đúng các trang đã ký. */
export const REVALIDATE_MAX_SKEW_SECONDS = 300;
/** Trần đường mỗi lượt: thao tác hàng loạt (ẩn 200 bài) không biến thành 200 lượt dựng lại. */
export const REVALIDATE_MAX_PATHS = 16;

/** Khuôn slug của content-service (`SLUG_RE` ở services/content-service/src/index.ts). */
const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';
const LIST_PATHS = new Set(['/', '/blog', '/docs', '/projects', '/changelog']);
const SLUG_PATH = new RegExp(`^/(?:blog|docs|projects|apps|blog/chuyen-muc)/${SLUG}$`);

/** Đường này có phải trang ISR được phép dựng lại theo yêu cầu không. */
export function isRevalidatablePath(p: unknown): p is string {
  return typeof p === 'string' && p.length <= 200 && (LIST_PATHS.has(p) || SLUG_PATH.test(p));
}

/** Trang slug (có thể nằm trong lớp cache 404 của `lib/slug404Cache.ts`). */
export const isSlugPath = (p: string): boolean => /^\/(?:blog|docs|projects)\/[^/]+$/.test(p);

export function readRevalidateSecret(env: Record<string, string | undefined>): string | null {
  const s = env[REVALIDATE_SECRET_ENV];
  return s && s.length >= REVALIDATE_SECRET_MIN_LEN ? s : null;
}

const mac = (secret: string, ts: number, paths: readonly string[]): string =>
  createHmac('sha256', secret)
    .update(`${ts}\n${paths.join('\n')}`)
    .digest('base64url');

/** Giá trị header `x-tsu-revalidate: <ts>.<base64url HMAC-SHA256(secret, "<ts>\n<đường>\n...")>`. */
export function signRevalidate(
  secret: string,
  paths: readonly string[],
  nowMs = Date.now()
): string {
  const ts = Math.floor(nowMs / 1000);
  return `${ts}.${mac(secret, ts, paths)}`;
}

/** Kiểm chữ ký (so sánh hằng thời gian) và độ lệch đồng hồ. */
export function verifyRevalidate(
  secret: string,
  header: unknown,
  paths: readonly string[],
  nowMs = Date.now()
): boolean {
  if (typeof header !== 'string') return false;
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(header);
  if (!m) return false;
  const ts = Number(m[1]);
  if (Math.abs(Math.floor(nowMs / 1000) - ts) > REVALIDATE_MAX_SKEW_SECONDS) return false;
  const want = Buffer.from(mac(secret, ts, paths));
  const got = Buffer.from(m[2] as string);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Lọc + khử trùng danh sách đường; `null` khi có đường ngoài danh sách trắng hoặc vượt trần. */
export function parsePaths(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const paths = [...new Set(raw)];
  if (paths.length > REVALIDATE_MAX_PATHS || !paths.every(isRevalidatablePath)) return null;
  return paths as string[];
}
