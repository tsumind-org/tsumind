import React from 'react';
import { Button, Card } from '@tsumind/ui';

import { signIn } from '../lib/session';

// Thẻ "không vào được" dùng chung của trạm điều hành. 401 và 403 là hai chuyện khác nhau: 403 = đã đăng nhập nhưng
// thiếu vai trò; 401 = phiên không còn hợp lệ (hết hạn, bị thu hồi, hay phiên cũ mang tên đã bị chặn). Gộp cả hai
// vào "Không có quyền" từng làm chủ sở hữu tưởng mình mất vai trò trong khi chỉ cần đăng nhập lại (17/12/2026).
export function AccessDenied({ expired, need }: { expired: boolean; need: string }) {
  return (
    <Card className="mx-auto max-w-md p-8 text-center">
      <h1 className="mb-2 text-lg font-semibold text-fg">
        {expired ? 'Phiên đăng nhập đã hết hiệu lực' : 'Không có quyền'}
      </h1>
      <p className="text-fg-secondary">{expired ? 'Hãy đăng nhập lại để tiếp tục.' : need}</p>
      {expired && (
        <Button className="mt-4" onClick={() => signIn()}>
          Đăng nhập lại
        </Button>
      )}
    </Card>
  );
}
