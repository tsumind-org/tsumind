import React, { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@tsumind/ui';

import { Notice } from '../../../frontend-main/components/AuthShell';
import SettingsLayout, { ComingSoon, Section } from '../../components/SettingsLayout';
import { post, type Msg } from '../../lib/accountApi';
import { useConfirm } from '../../lib/useConfirm';

/**
 * Phiên & thiết bị (TDD v2 mục 10.2, ST-05). Danh sách từng thiết bị là "Sắp có": phiên là JWT không trạng thái +
 * `sessionVersion`, không có bảng phiên để liệt kê (cần migration - chương 15). Vẽ danh sách giả còn tệ hơn không vẽ.
 */
export default function SessionsPage() {
  const { update } = useSession();
  const { ask, dialog } = useConfirm();
  const [msg, setMsg] = useState<Msg>(null);
  const [revoking, setRevoking] = useState(false);

  const revokeAll = () =>
    ask({
      title: 'Đăng xuất khỏi mọi thiết bị khác?',
      body: 'Các phiên khác mất hiệu lực ngay. Thiết bị này vẫn được giữ đăng nhập.',
      confirmLabel: 'Đăng xuất thiết bị khác',
      danger: true,
      run: async () => {
        setRevoking(true);
        const { ok } = await post('security/revoke-all');
        // BẮT BUỘC làm mới phiên hiện tại: revoke-all tăng sessionVersion nên token của chính tab này cũng thành cũ -
        // không update() thì tab này bị đá ra ngay, trông như thao tác hỏng. update() đọc lại từ DB.
        if (ok) await update();
        setRevoking(false);
        setMsg(
          ok
            ? { kind: 'ok', text: 'Đã đăng xuất khỏi mọi thiết bị khác.' }
            : { kind: 'error', text: 'Không thực hiện được. Hãy thử lại.' }
        );
      },
    });

  return (
    <SettingsLayout
      active="sessions"
      title="Phiên & thiết bị"
      description="Nơi bạn đang đăng nhập bằng tài khoản này."
    >
      {msg && (
        <div className="mb-4">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}
      <div className="space-y-6">
        <Section
          title="Đăng xuất khỏi mọi thiết bị khác"
          hint="Nghi ngờ ai đó còn đăng nhập trên thiết bị của bạn? Đăng xuất tất cả - các phiên khác mất hiệu lực ngay."
        >
          <Button variant="secondary" onClick={revokeAll} disabled={revoking}>
            {revoking ? 'Đang xử lý…' : 'Đăng xuất thiết bị khác'}
          </Button>
        </Section>
        <ComingSoon>
          Danh sách từng thiết bị đang đăng nhập (trình duyệt, lần hoạt động cuối) và đăng xuất
          riêng từng thiết bị. Trong lúc chờ, xem các lần đăng nhập ở{' '}
          <a href="/settings/activity" className="text-link underline">
            Hoạt động
          </a>
          .
        </ComingSoon>
      </div>
      {dialog}
    </SettingsLayout>
  );
}
