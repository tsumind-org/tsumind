import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@tsumind/ui';

import { Notice } from '../../../frontend-main/components/AuthShell';
import { deviceOf } from '../../../frontend-main/components/SecurityEventList';
import { formatDateTimeVN } from '../../../frontend-main/lib/format';
import { hienIp } from '../../../frontend-main/lib/ip';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import SettingsLayout, { ComingSoon, Section } from '../../components/SettingsLayout';
import { post, type Msg } from '../../lib/accountApi';
import { countryLabel, loginMethodLabel } from '../../lib/loginLabels';
import { useConfirm } from '../../lib/useConfirm';

type RecentLogin = {
  id: string;
  createdAt: string;
  ip: string | null;
  country: string | null;
  userAgent: string | null;
  method: string;
};

/**
 * Phiên & thiết bị (TDD v2 mục 10.2, ST-05). "Đăng nhập gần đây" (UX3-a 5.3b, DB-08) là các sự kiện `login` - KHÔNG phải
 * danh sách phiên đang sống: phiên là JWT không trạng thái + `sessionVersion`, không có bảng phiên để liệt kê (cần
 * migration - chương 15). Danh sách phiên + đăng xuất riêng từng thiết bị vẫn "Sắp có"; vẽ danh sách giả còn tệ hơn.
 */
export default function SessionsPage() {
  const { update, status } = useSession();
  const { ask, dialog } = useConfirm();
  const [msg, setMsg] = useState<Msg>(null);
  const [revoking, setRevoking] = useState(false);
  const [logins, setLogins] = useState<RecentLogin[] | null>(null);
  const [loginsFailed, setLoginsFailed] = useState(false);

  const loadLogins = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('security/logins');
    if (signal?.aborted) return;
    const rows = (data as { data?: RecentLogin[] }).data;
    setLoginsFailed(!ok || !Array.isArray(rows));
    setLogins(ok && Array.isArray(rows) ? rows : []);
  }, []);
  useLoader(loadLogins, status === 'authenticated');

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
        <Section
          title="Đăng nhập gần đây"
          hint="Các lần đăng nhập mới nhất vào tài khoản này. Có lần nào không phải bạn? Đổi mật khẩu rồi đăng xuất mọi thiết bị khác."
        >
          {logins === null ? (
            <p className="text-sm text-fg-muted">Đang tải…</p>
          ) : loginsFailed ? (
            <Notice kind="error">Không tải được danh sách đăng nhập. Hãy tải lại trang.</Notice>
          ) : logins.length === 0 ? (
            <p className="text-sm text-fg-muted">Chưa có lần đăng nhập nào được ghi lại.</p>
          ) : (
            <ul className="divide-y divide-line">
              {logins.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-fg">
                      {deviceOf(l.userAgent) ?? 'Không rõ thiết bị'}
                    </span>
                    <div className="text-xs text-fg-muted">
                      {[loginMethodLabel(l.method), countryLabel(l.country), l.ip && hienIp(l.ip)]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-fg-muted">
                    {formatDateTimeVN(l.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-fg-muted">
            Toàn bộ nhật ký bảo mật ở{' '}
            <a href="/settings/activity" className="text-link underline">
              Hoạt động
            </a>
            .
          </p>
        </Section>
        <ComingSoon>
          Danh sách từng phiên đang đăng nhập (lần hoạt động cuối) và đăng xuất riêng từng thiết bị.
        </ComingSoon>
      </div>
      {dialog}
    </SettingsLayout>
  );
}
