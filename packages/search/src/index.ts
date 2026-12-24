// @tsumind/search - chuẩn hoá tiếng Việt để so khớp (.standards/docs/SEARCH_AND_FILTER.md §3).
// Ô tìm ở trang /apps dùng; phần lập chỉ mục bài và tài liệu đã gỡ 24/12/2026.
//
// Thuần TypeScript, KHÔNG phụ thuộc - chạy được cả trong Node (services) lẫn
// Cloudflare Workers (frontend).

/**
 * Bỏ dấu tiếng Việt. Xử lý riêng đ/Đ vì NFD KHÔNG tách được hai ký tự này -
 * đây là cái bẫy phổ biến nhất khi xử lý tiếng Việt.
 */
export function viRemoveDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd')
    .replace(/\u0110/g, 'D');
}

/** Chuẩn hoá để so khớp: NFC -> chữ thường -> bỏ dấu -> gộp khoảng trắng. */
export function viNormalizeText(input: string): string {
  return viRemoveDiacritics(input.normalize('NFC').toLowerCase()).replace(/\s+/g, ' ').trim();
}
