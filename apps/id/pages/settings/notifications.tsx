import React from 'react';

import SettingsLayout, { ComingSoon } from '../../components/SettingsLayout';

/** Thông báo (TDD v2 ST-06): chưa có API (WF-09, P7) ⇒ "Sắp có", không dữ liệu giả (PR-08). */
export default function NotificationsPage() {
  return (
    <SettingsLayout active="notifications" title="Thông báo">
      <ComingSoon>
        Chọn thư bạn muốn nhận (bình luận, bài viết mới, bản phát hành). Thư bảo mật (đổi mật khẩu,
        đăng nhập lạ) luôn được gửi và không tắt được.
      </ComingSoon>
    </SettingsLayout>
  );
}
