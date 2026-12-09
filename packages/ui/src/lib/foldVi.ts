/**
 * Bỏ dấu tiếng Việt + chữ thường để so khớp "gõ không dấu vẫn ra" ở phía trình duyệt (lọc app cục bộ của bảng lệnh).
 * Cùng quy tắc với `searchBodyNorm` của máy chủ (SEARCH_AND_FILTER): NFD rồi bỏ dấu kết hợp, `đ` → `d`.
 */
export const foldVi = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
