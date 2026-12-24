import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@tsumind/ui';

import { Notice } from '../../../frontend-main/components/AuthShell';
import { formatDateTimeVN } from '../../../frontend-main/lib/format';
import { RETIRED_APPS, retiredAppNotice } from '../../../frontend-main/lib/retiredApps';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import SettingsLayout, { Section } from '../../components/SettingsLayout';
import { post, SESSION_EXPIRED, type Msg } from '../../lib/accountApi';
import { scopeLabel } from '../../lib/loginLabels';
import { useConfirm } from '../../lib/useConfirm';

type ConnectedApp = {
  clientId: string;
  name: string;
  scopes: string[];
  lastGrantedAt: string | null;
  grants: number;
};

/**
 * Ứng dụng kết nối (TDD v2 ST-06, UX3-a 5.3b): app đã được cho phép đăng nhập bằng tài khoản TsuMIND (Grant OIDC còn
 * hạn, gộp theo app) + thu hồi. Thu hồi cắt MỌI lần đồng ý của app đó cùng token của chúng - app phải xin lại quyền ở
 * lần đăng nhập sau.
 */
export default function ConnectedPage() {
  const { status } = useSession();
  const { ask, dialog } = useConfirm();
  const [apps, setApps] = useState<ConnectedApp[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('security/connected');
    if (signal?.aborted) return;
    const rows = (data as { data?: ConnectedApp[] }).data;
    setFailed(!ok || !Array.isArray(rows));
    setApps(ok && Array.isArray(rows) ? rows : []);
  }, []);
  useLoader(load, status === 'authenticated');

  const revoke = (app: ConnectedApp) =>
    ask({
      title: `Thu hồi quyền của ${app.name}?`,
      body: `Từ lần đăng nhập tới, ${app.name} phải xin bạn cho phép lại mới dùng được tài khoản TsuMIND. Phiên đang mở bên trong ứng dụng có thể còn tới khi ứng dụng tự đăng xuất. Dữ liệu bạn đã lưu trong ứng dụng đó không bị xoá.`,
      confirmLabel: 'Thu hồi quyền',
      danger: true,
      run: async () => {
        const {
          ok,
          status: code,
          data,
        } = await post('security/connected/revoke', { clientId: app.clientId });
        // CHỈ 404 mang mã `nothing_to_revoke` nghĩa là không còn gì để thu hồi (tab khác vừa thu hồi, quyền vừa hết hạn).
        // 404 khác (proxy chưa mở route, backend chưa deploy) mà hiện "Đã thu hồi" là nói dối về một việc bảo mật.
        if (ok || (code === 404 && data.error === 'nothing_to_revoke')) {
          setApps((cur) => (cur ?? []).filter((a) => a.clientId !== app.clientId));
          setMsg({ kind: 'ok', text: `Đã thu hồi quyền của ${app.name}.` });
        } else {
          setMsg({
            kind: 'error',
            text: code === 401 ? SESSION_EXPIRED : 'Không thu hồi được. Hãy thử lại.',
          });
        }
      },
    });

  return (
    <SettingsLayout
      active="connected"
      title="Ứng dụng kết nối"
      description="Ứng dụng bạn đã cho phép đăng nhập bằng tài khoản TsuMIND."
    >
      {msg && (
        <div className="mb-4">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}
      <div className="space-y-6">
        <Section
          title="Ứng dụng đã cấp quyền"
          hint="Không còn dùng hoặc không nhận ra một ứng dụng? Thu hồi quyền của nó."
        >
          {apps === null ? (
            <p className="text-sm text-fg-muted">Đang tải…</p>
          ) : failed ? (
            <Notice kind="error">Không tải được danh sách ứng dụng. Hãy tải lại trang.</Notice>
          ) : apps.length === 0 ? (
            <p className="text-sm text-fg-muted">Chưa có ứng dụng nào được cấp quyền.</p>
          ) : (
            <ul className="divide-y divide-line">
              {apps.map((a) => (
                <li
                  key={a.clientId}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-fg">{a.name}</span>
                    <div className="text-xs text-fg-muted">
                      {a.scopes.map(scopeLabel).join(' · ')}
                    </div>
                    {a.lastGrantedAt && (
                      <div className="text-xs text-fg-muted">
                        Cho phép lần cuối {formatDateTimeVN(a.lastGrantedAt)}
                      </div>
                    )}
                    {RETIRED_APPS.filter((r) => r.clientId === a.clientId).map((r) => (
                      <p key={r.clientId} className="mt-1 text-xs text-fg-secondary">
                        {retiredAppNotice(r)}
                      </p>
                    ))}
                  </div>
                  <Button variant="secondary" onClick={() => revoke(a)}>
                    Thu hồi
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <p className="text-sm text-fg-muted">
          Tài khoản Google/GitHub dùng để đăng nhập nằm ở{' '}
          <a href="/settings/security#lien-ket" className="text-link underline">
            Bảo mật
          </a>
          .
        </p>
      </div>
      {dialog}
    </SettingsLayout>
  );
}
