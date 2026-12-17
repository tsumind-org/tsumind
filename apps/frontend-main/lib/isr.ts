/**
 * Cache ở biên cho các trang ĐỌC công khai (kế hoạch Q4/2026 §6.3).
 *
 * Trước đây 7 trang đọc dùng getServerSideProps: MỖI lượt xem đi Worker → Render
 * → Neon. Hai hệ quả, cả hai đã xảy ra: hạn mức compute của database thành sự cố
 * toàn site, và chính lượt xem trang TIÊU hạn mức đó. Nay các trang này là ISR:
 * bản dựng nằm trong R2 (open-next.config.ts), lượt xem đọc từ cache, chỉ lượt
 * DỰNG LẠI mới chạm backend.
 *
 * 🔴 Bất biến quan trọng nhất của tệp: một lượt dựng lại THẤT BẠI không bao giờ
 * được GHI ĐÈ bản cache tốt. Next chỉ giữ bản cũ khi getStaticProps NÉM LỖI; trả
 * về props `failed: true` thì Next coi đó là trang mới hợp lệ và cache luôn trang
 * lỗi. Vì thế lúc chạy thật, backend chết ⇒ `keepStaleOnFailure` ném ⇒ người đọc
 * vẫn thấy nội dung ĐẦY ĐỦ của lần dựng tốt gần nhất. Đó chính là điều biến
 * "database chết = site chết" thành "database chết = chưa đăng được bài mới".
 *
 * Ngoại lệ duy nhất là lúc `next build`: chưa có bản cache nào để giữ, ném lỗi thì
 * cả lần build hỏng. Khi đó trả trang trạng thái lỗi với nhịp dựng lại NGẮN để
 * lượt xem đầu tiên sau khi backend sống lại dựng ra bản thật.
 *
 * Một slug CHƯA TỪNG được dựng (bài mới, chưa ai mở) mà backend đang chết thì
 * không có bản cũ nào để phục vụ, và trả props lỗi thì sẽ cache lỗi - nên vẫn
 * phải NÉM. Lỗi ném ra mang `code = UPSTREAM_UNAVAILABLE`; `pages/_error.tsx` nhận
 * ra mã đó và trả **503 + Retry-After** kèm trang "tạm thời chưa tải được" thay
 * cho 500 trần. Trang lỗi không vào cache: Next gắn `no-store` cho mọi phản hồi
 * lỗi, và lượt dựng thất bại không ghi gì vào R2.
 */

/*
 * Nhịp dựng lại khi mọi thứ bình thường. 🔴 MỖI lượt dựng lại chạm Neon, và lượt
 * dựng lại do BOT kích hoạt chứ không do người: đo 07/12/2026 (log E57P01 của
 * Render × analytics Cloudflare theo phút), với 300 giây cho mọi trang, Neon thức
 * 17,9 giờ/ngày ⇒ dự báo 142/100 CU-giờ/tháng. Lượt đánh thức đầu sau mỗi lần ngủ:
 * `/blog/<slug>` 46, `/` 30, `/docs/<slug>` 10 - phần lớn là slug bài ĐÃ GỠ thời
 * Toà soạn mà crawler còn nhớ (172/180 đường ISR được gọi không có trong sitemap).
 * Mô phỏng trên chính lưu lượng đó: danh sách 1 giờ + slug 24 giờ + notFound 7 ngày
 * ⇒ ~7 giờ/ngày ≈ 54 CU-giờ/tháng. Đừng hạ lại về phút: mỗi trang đi vào nhịp ngắn
 * là thêm một nguồn đánh thức theo lịch của crawler. Chi tiết: docs/free-tier.md.
 */

/**
 * Trang danh sách (`/`, `/blog`, `/docs`, `/projects`): dựng lại tối đa sau 1 giờ. Đăng/sửa qua console thì
 * hiện NGAY - console gọi dựng lại theo yêu cầu (lib/revalidate.ts); nhịp này chỉ còn là lưới an toàn.
 */
export const REVALIDATE_LIST_SECONDS = 60 * 60;

/** Trang một slug: sửa bài hiện ra sau tối đa 24 giờ. */
export const REVALIDATE_SLUG_SECONDS = 24 * 60 * 60;

/**
 * Slug không tồn tại (`notFound`): 7 ngày. Crawler gọi lại hàng trăm slug đã gỡ; với
 * nhịp ngắn, mỗi slug thành một lượt đánh thức Neon định kỳ. Bài MỚI đăng trùng một
 * slug từng 404 trong 7 ngày đó thì vẫn 404 tới hết hạn - đổi slug hoặc chờ.
 */
export const REVALIDATE_NOT_FOUND_SECONDS = 7 * 24 * 60 * 60;

/**
 * Kết quả cho slug không có. `NOT_FOUND` (không có, đã xoá, lưu trữ, nháp, bỏ công bố) ⇒ 404, được cache
 * 7 ngày ở lớp bọc Worker (lib/slug404Cache.ts; `revalidate` ở đây vô tác dụng trên OpenNext nhưng giữ
 * đúng ngữ nghĩa Next). CHỈ `SCHEDULED` (đã đăng, hẹn giờ tương lai) ⇒ NÉM ⇒ 503 không cache, để bài hẹn
 * giờ không kẹt 404 cả tuần sau giờ đăng. 🔴 Đừng ném cho mã nào khác: ném thì ISR giữ bản 200 cũ, nên
 * bài đã lưu trữ sẽ hiện công khai MÃI (rà độc lập PR #530 bắt đúng lỗi này).
 */
export function notFoundResult(
  absent: string | undefined,
  page: string
): { notFound: true; revalidate: number } {
  if (absent === 'SCHEDULED') throw new NotYetPublishedError(page);
  return { notFound: true, revalidate: REVALIDATE_NOT_FOUND_SECONDS };
}

/** Nhịp theo loại trang: tên trang có `[slug]` ⇒ trang slug, còn lại ⇒ danh sách. */
export function revalidateFor(page: string): number {
  return page.includes('[') ? REVALIDATE_SLUG_SECONDS : REVALIDATE_LIST_SECONDS;
}

/**
 * Nhịp dựng lại cho trang dựng ra lúc build mà không đọc được backend.
 *
 * Máy build KHÔNG có token production, nên MỌI lần deploy đều đẩy lên R2 một bản
 * rỗng của 7 trang ISR. Với 30 giây như trước, người mở site ngay sau deploy thấy
 * "Không tải được..." (chủ dự án chụp đúng cảnh này ở /docs, 05/11/2026). 1 giây
 * là mức thấp nhất Next nhận: lượt xem đầu tiên kích hoạt dựng lại ngay, và
 * `useRecoverBuildPlaceholder` ở phía trình duyệt nạp lại bản thật.
 */
export const REVALIDATE_ON_FAILURE_SECONDS = 1;

const isBuildPhase = (): boolean => process.env.NEXT_PHASE === 'phase-production-build';

/**
 * Mã nhận diện lỗi "backend không trả lời". Đọc bằng `code`, KHÔNG bằng
 * `instanceof` hay tên lớp: bản dựng Worker đi qua bundler, lớp có thể bị nạp
 * hai lần hoặc đổi tên, còn một thuộc tính chuỗi thì sống qua mọi thứ đó.
 */
export const UPSTREAM_UNAVAILABLE = 'UPSTREAM_UNAVAILABLE';

/** Nhịp gợi ý thử lại (giây) trong `Retry-After` của trang 503. */
export const RETRY_AFTER_SECONDS = 60;

/** Lỗi có tên riêng để log của Worker nói rõ đây là "giữ bản cũ", không phải bug. */
export class UpstreamUnavailableError extends Error {
  readonly code = UPSTREAM_UNAVAILABLE;
  constructor(page: string) {
    super(`[isr] ${page}: backend không trả lời - giữ bản cache gần nhất, không ghi đè`);
    this.name = 'UpstreamUnavailableError';
  }
}

/** Bài hẹn giờ chưa tới giờ: 503 không cache (cùng mã nên `_error.tsx` trả 503 + Retry-After). */
export class NotYetPublishedError extends Error {
  readonly code = UPSTREAM_UNAVAILABLE;
  constructor(page: string) {
    super(`[isr] ${page}: nội dung chưa đăng - 503 không cache, không ghi 404`);
    this.name = 'NotYetPublishedError';
  }
}

/** Lỗi này có phải "backend tạm thời không trả lời" không (⇒ 503, không phải 500). */
export function isUpstreamUnavailable(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; name?: unknown };
  return e.code === UPSTREAM_UNAVAILABLE || e.name === 'UpstreamUnavailableError';
}

/**
 * Gọi ngay sau lượt đọc dữ liệu chính của trang. `failed` lúc chạy ⇒ ném (giữ bản
 * cũ). Lúc build ⇒ trả về nhịp dựng lại ngắn để trang lỗi không sống lâu.
 */
export function keepStaleOnFailure(failed: boolean, page: string): number {
  if (!failed) return revalidateFor(page);
  if (isBuildPhase()) return REVALIDATE_ON_FAILURE_SECONDS;
  throw new UpstreamUnavailableError(page);
}

/** Phần của ServerResponse mà `pages/_error.tsx` cần - đủ hẹp để test bằng đối tượng giả. */
export type ErrorResponseLike = {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
};

/**
 * Chọn mã trạng thái cho trang lỗi. Backend tạm thời không trả lời ⇒ 503 +
 * Retry-After (ghi thẳng vào `res`); mọi lỗi khác giữ mã Next đã đặt (500).
 */
export function resolveErrorStatus(res: ErrorResponseLike | undefined, err: unknown): number {
  if (res && isUpstreamUnavailable(err)) {
    res.statusCode = 503;
    res.setHeader('Retry-After', String(RETRY_AFTER_SECONDS));
    return 503;
  }
  const code = res?.statusCode ?? (err as { statusCode?: number } | null)?.statusCode ?? 500;
  return code >= 400 ? code : 500;
}
