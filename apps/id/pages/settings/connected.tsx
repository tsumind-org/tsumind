import React from 'react';

import SettingsLayout, { ComingSoon } from '../../components/SettingsLayout';

/**
 * Ứng dụng kết nối (TDD v2 ST-06): ứng dụng OIDC đã được cấp quyền + thu hồi. Chưa có endpoint liệt kê grant (UX3-a
 * 5.3b) ⇒ "Sắp có", không dữ liệu giả (PR-08).
 */
export default function ConnectedPage() {
  return (
    <SettingsLayout active="connected" title="Ứng dụng kết nối">
      <ComingSoon>
        Danh sách ứng dụng bạn đã cho phép đăng nhập bằng tài khoản TsuMIND, kèm nút thu hồi quyền.
        Tài khoản Google/GitHub dùng để đăng nhập nằm ở{' '}
        <a href="/settings/security#lien-ket" className="text-link underline">
          Bảo mật
        </a>
        .
      </ComingSoon>
    </SettingsLayout>
  );
}
