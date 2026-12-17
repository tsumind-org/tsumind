/**
 * Console → Worker `tsumind`: dựng lại trang ISR công khai ngay sau một lượt ghi nội dung thành công (Phase
 * NEON-HM). Hợp đồng ký + danh sách trắng: apps/frontend-main/lib/revalidate.ts.
 *
 * Trang cần dựng lại SUY RA TỪ MÁY CHỦ: đường dẫn ghi (đã qua danh sách trắng của proxy) và phản hồi của
 * content-service (slug MỚI sau khi đổi). Ngoại lệ duy nhất là gợi ý `x-tsu-project` cho thao tác theo id bản
 * phát hành (backend không trả slug dự án): nó chỉ chọn MỘT trang `/projects/<slug>` để dựng lại từ DB, qua
 * khuôn slug - sai gợi ý chỉ làm mới nhầm một trang, không đổi được nội dung nào.
 *
 * Không có `REVALIDATE_SECRET` (dev chưa đặt, hoặc quên ở production) ⇒ bỏ qua, trang vẫn tự dựng lại theo nhịp
 * ISR. Lỗi ở đây KHÔNG BAO GIỜ làm hỏng lượt ghi: chạy trong `waitUntil`, sau khi đã trả lời người dùng.
 *
 * Phần GỬI nằm ở `revalidateSend.ts` (nhập `@opennextjs/cloudflare` - gói ESM jest không nạp được); tệp này thuần.
 */
import {
  REVALIDATE_HEADER,
  REVALIDATE_MAX_PATHS,
  isRevalidatablePath,
  signRevalidate,
} from '../../frontend-main/lib/revalidate';

export const PROJECT_HINT_HEADER = 'x-tsu-project';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slugOf = (v: unknown): string | null =>
  typeof v === 'string' && v.length <= 120 && SLUG_RE.test(v) ? v : null;

export type WriteInfo = {
  method: string;
  /** Các đoạn sau `/api/content/`, ví dụ `['author', 'posts', 'bai-moi', 'transition']`. */
  parts: readonly string[];
  /** Thân request (chỉ đọc `kind` của thao tác hàng loạt). */
  body?: unknown;
  /** Phản hồi JSON của content-service (lượt ghi đã thành công). */
  data?: unknown;
  /** Gợi ý slug dự án cho `/admin/releases/:id*`. */
  projectHint?: unknown;
};

const field = (o: unknown, k: string): unknown =>
  o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined;

/** Trang công khai bị lượt ghi này làm cũ. Danh sách rỗng ⇒ không dựng lại gì. */
export function pathsForWrite(w: WriteInfo): string[] {
  if (w.method === 'GET') return [];
  const [zone, kind, id, action] = w.parts;
  const out: string[] = [];
  const slugs = (prefix: string, ...vals: unknown[]) => {
    for (const v of vals) {
      const s = slugOf(v);
      if (s) out.push(`${prefix}/${s}`);
    }
  };
  const newSlug = field(w.data, 'slug');

  if (kind === 'posts' && (zone === 'author' || zone === 'admin')) {
    // Tự lưu chỉ chạm bản Nháp (content-service 409 cho mọi trạng thái khác) - không có gì công khai đổi.
    if (action === 'autosave') return [];
    out.push('/', '/blog');
    // `admin/posts/:id` dùng id, không phải slug - chỉ slug trong phản hồi mới đáng tin.
    slugs('/blog', zone === 'author' ? id : undefined, newSlug);
  } else if (zone === 'author' && kind === 'docs') {
    out.push('/docs');
    slugs('/docs', id, newSlug);
  } else if (zone === 'admin' && kind === 'categories') {
    out.push('/blog');
    slugs('/blog/chuyen-muc', newSlug);
  } else if (zone === 'admin' && kind === 'content' && id === 'bulk') {
    const k = field(w.body, 'kind');
    const changed = field(w.data, 'changed');
    if ((k !== 'post' && k !== 'doc') || !Array.isArray(changed) || changed.length === 0) return [];
    if (k === 'post') out.push('/', '/blog');
    else out.push('/docs');
    slugs(k === 'post' ? '/blog' : '/docs', ...changed);
  } else if (zone === 'admin' && kind === 'projects') {
    // `upload-url` chỉ cấp URL tải lên - chưa có gì công bố.
    if (action === 'releases' && w.parts[4] === 'upload-url') return [];
    out.push('/', '/projects', '/changelog');
    slugs('/projects', id, newSlug);
    slugs('/apps', id, newSlug);
  } else if (zone === 'admin' && kind === 'releases') {
    if (action === 'history') return [];
    out.push('/', '/changelog');
    slugs('/projects', w.projectHint);
    slugs('/apps', w.projectHint);
  } else {
    return [];
  }
  // Danh sách (đứng trước) giữ chỗ trước; slug vượt trần tự dựng lại theo nhịp ISR.
  return [...new Set(out)].filter(isRevalidatablePath).slice(0, REVALIDATE_MAX_PATHS);
}

/** Request ký sẵn gửi tới `POST <main>/api/revalidate`. */
export function revalidateRequest(
  paths: readonly string[],
  secret: string,
  mainUrl: string,
  nowMs = Date.now()
): Request {
  return new Request(`${mainUrl.replace(/\/+$/, '')}/api/revalidate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [REVALIDATE_HEADER]: signRevalidate(secret, paths, nowMs),
    },
    body: JSON.stringify({ paths }),
  });
}
