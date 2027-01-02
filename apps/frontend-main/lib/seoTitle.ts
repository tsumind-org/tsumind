export const SITE_NAME = 'TsuMIND';

/**
 * Tiêu đề tab "Trang - TsuMIND". Trang đã kết bằng tên site (vd "Nội quy TsuMIND") thì không nối thêm, nếu không tab
 * đọc "Nội quy TsuMIND - TsuMIND" (công cụ quét giao diện của phiếu 20261113-07 bắt lỗi "tiêu đề lặp").
 */
export function tieuDeDayDu(title?: string): string {
  if (!title) return `${SITE_NAME} - Hệ sinh thái phần mềm cho người Việt`;
  const t = title.trim();
  return new RegExp(`(^|\\s)${SITE_NAME}$`, 'i').test(t) ? t : `${t} - ${SITE_NAME}`;
}
