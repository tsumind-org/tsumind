/**
 * Bộ lọc HTML của chính sách Trusted Types `default` (CP3). Console không còn trang nào đổ HTML từ dữ liệu (trình soạn
 * và xem trước Markdown gỡ 24/12/2026); bộ lọc GIỮ làm lưới an toàn cho sink HTML thêm sau này hoặc trong thư viện.
 */
import DOMPurify from 'dompurify';

export function installSanitizer(): void {
  if (typeof window === 'undefined') return;
  window.tsuSanitizeHtml = (html: string) => DOMPurify.sanitize(html);
}

declare global {
  interface Window {
    tsuSanitizeHtml?: (html: string) => string;
  }
}
