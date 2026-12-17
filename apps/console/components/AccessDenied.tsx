import React from 'react';
import { Button, CONSOLE_URL, Card, ID_URL } from '@tsumind/ui';

// Thẻ "không vào được" dùng chung của trạm điều hành. 401 và 403 là hai chuyện khác nhau: 403 = đã đăng nhập nhưng
// thiếu vai trò; 401 = phiên không còn hợp lệ (hết hạn, bị thu hồi, hay phiên cũ mang tên đã bị chặn). Gộp cả hai
// vào "Không có quyền" từng làm chủ sở hữu tưởng mình mất vai trò trong khi chỉ cần đăng nhập lại (17/12/2026).
//
// Nút của thẻ 401 đi qua trang ĐĂNG XUẤT của `id.`, không thẳng tới `/login`: trang đăng nhập của `id.` thấy cookie
// phiên còn đó (kể cả phiên cũ đã bị backend từ chối) thì chuyển ngay về console, người dùng lại nhận 401 (rà độc lập
// #725). Đăng xuất xong, console tự đưa về đăng nhập.
export const SIGN_OUT_HREF = `${ID_URL}/signout?callbackUrl=${encodeURIComponent(`${CONSOLE_URL}/`)}`;

export function AccessDenied({ expired, need }: { expired: boolean; need: string }) {
  return (
    <Card className="mx-auto max-w-md p-8 text-center">
      <h1 className="mb-2 text-lg font-semibold text-fg">
        {expired ? 'Phiên đăng nhập đã hết hiệu lực' : 'Không có quyền'}
      </h1>
      <p className="text-fg-secondary">
        {expired ? 'Hãy đăng xuất rồi đăng nhập lại để tiếp tục.' : need}
      </p>
      {expired && (
        <Button as="a" href={SIGN_OUT_HREF} className="mt-4">
          Đăng xuất và đăng nhập lại
        </Button>
      )}
    </Card>
  );
}
