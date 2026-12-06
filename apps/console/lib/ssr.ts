/** `getServerSideProps` chung của mọi trang điều hành: chỉ đọc người đang xem, không gọi backend. */
import type { GetServerSideProps } from 'next';

import { gateFor } from './areas';
import { readSessionToken, viewerFrom, type Viewer } from './server';

/**
 * Mã trạng thái khớp màn hình `RoleGate` vẽ (AD-01): thiếu vai trò ⇒ 403, chưa đăng nhập ⇒ 401. Chỉ là tín hiệu cho
 * công cụ đo và trình duyệt - cổng quyền thật vẫn ở backend (đọc `User.role` trong DB, fail closed).
 */
export const getServerSideProps: GetServerSideProps<{ viewer: Viewer }> = async ({
  req,
  res,
  resolvedUrl,
}) => {
  const viewer = viewerFrom(await readSessionToken(req));
  const gate = gateFor(resolvedUrl, viewer?.role);
  if (gate === 'forbidden') res.statusCode = 403;
  else if (gate === 'unauthenticated') res.statusCode = 401;
  return { props: { viewer } };
};
