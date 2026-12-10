/**
 * Các khu của trạm điều hành - một nguồn cho thanh điều hướng và trang Tổng quan. `min` chỉ để ẨN mục không dùng
 * được; cổng quyền thật ở backend (đọc `User.role` trong DB, fail closed).
 */
import type { IconName } from '@tsumind/ui';
import { hasAtLeastRole, type Role } from '@tsumind/types';

/** Nhóm của thanh bên trái (CON1-a, chủ dự án chốt 10/12/2026) - thứ tự ở đây là thứ tự hiển thị. */
export const GROUPS = ['Nội dung', 'Phát hành', 'Tài khoản', 'An ninh'] as const;
export type AreaGroup = (typeof GROUPS)[number];

export type Area = {
  href: string;
  label: string;
  desc: string;
  min: Role;
  group: AreaGroup;
  icon: IconName;
};

export const AREAS: Area[] = [
  {
    href: '/studio',
    label: 'Studio',
    desc: 'Soạn bài viết và tài liệu, lịch sử phiên bản, gửi duyệt.',
    min: 'AUTHOR',
    group: 'Nội dung',
    icon: 'pen',
  },
  {
    href: '/review',
    label: 'Duyệt bài',
    desc: 'Hàng chờ duyệt, xuất bản, trả lại và ghim bài.',
    min: 'MODERATOR',
    group: 'Nội dung',
    icon: 'check-circle',
  },
  {
    href: '/content',
    label: 'Kiểm duyệt nội dung',
    desc: 'Ẩn hoặc khôi phục hàng loạt bài viết, tài liệu.',
    min: 'ADMIN',
    group: 'Nội dung',
    icon: 'eye-off',
  },
  {
    href: '/projects',
    label: 'Dự án & phát hành',
    desc: 'Dự án, bản phát hành, giấy phép và trạng thái đăng ký bản quyền.',
    min: 'ADMIN',
    group: 'Phát hành',
    icon: 'package',
  },
  {
    href: '/release-security',
    label: 'An ninh phát hành',
    desc: 'Toàn vẹn tệp cài đặt, quét mã độc, thu hồi bản phát hành, nhật ký chỉ-thêm.',
    min: 'ADMIN',
    group: 'Phát hành',
    icon: 'seal',
  },
  {
    href: '/accounts',
    label: 'Tài khoản & phân quyền',
    desc: 'Tạo tài khoản, đổi vai trò, thu hồi phiên, tạm khoá, bí danh thư. Chỉ chủ sở hữu, cần 2FA.',
    min: 'OWNER',
    group: 'Tài khoản',
    icon: 'users',
  },
  {
    href: '/thanh-toan',
    label: 'Đối soát thanh toán',
    desc: 'Xác nhận chuyển khoản VietQR cho Pro và ủng hộ. Chỉ chủ sở hữu, bắt buộc 2FA.',
    min: 'OWNER',
    group: 'Tài khoản',
    icon: 'tag',
  },
  {
    href: '/security',
    label: 'Nhật ký bảo mật',
    desc: 'Sự kiện bảo mật xuyên tài khoản. Chỉ chủ sở hữu.',
    min: 'OWNER',
    group: 'An ninh',
    icon: 'shield',
  },
];

export const areasFor = (role: string | undefined): Area[] =>
  AREAS.filter((a) => hasAtLeastRole(role, a.min));

/** Các khu dùng được, gom theo nhóm của thanh bên (nhóm rỗng bị bỏ). */
export const groupedAreasFor = (
  role: string | undefined
): Array<{ group: AreaGroup; areas: Area[] }> => {
  const mine = areasFor(role);
  return GROUPS.map((group) => ({ group, areas: mine.filter((a) => a.group === group) })).filter(
    (g) => g.areas.length > 0
  );
};

/**
 * Khu chứa `pathname` (khớp tiền tố dài nhất theo từng đoạn: `/studio/posts/x` thuộc `/studio`, `/securityx` không
 * thuộc `/security`). `/` (Tổng quan) và đường ngoài bảng ⇒ `null` = không gác ở giao diện.
 */
export function areaFor(pathname: string): Area | null {
  const path = pathname.split(/[?#]/)[0] || '/';
  let best: Area | null = null;
  for (const a of AREAS) {
    if (
      (path === a.href || path.startsWith(`${a.href}/`)) &&
      a.href.length > (best?.href.length ?? 0)
    )
      best = a;
  }
  return best;
}

/** Kết quả gác của giao diện cho một trang: `ok`, chưa đăng nhập, hoặc đã đăng nhập mà thiếu vai trò. */
export type Gate = 'ok' | 'unauthenticated' | 'forbidden';

export function gateFor(pathname: string, role: string | undefined | null): Gate {
  const area = areaFor(pathname);
  if (!area) return 'ok';
  if (!role) return 'unauthenticated';
  return hasAtLeastRole(role, area.min) ? 'ok' : 'forbidden';
}
