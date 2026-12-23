import React, { useCallback, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { Button, Input } from '@tsumind/ui';

import { Notice } from '../../../frontend-main/components/AuthShell';
import SettingsLayout, { ComingSoon, Section } from '../../components/SettingsLayout';
import { post, type Msg } from '../../lib/accountApi';
import { useConfirm } from '../../lib/useConfirm';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import { useStepUp } from '../../../frontend-main/components/StepUpDialog';

/**
 * Quyền riêng tư (TDD v2 mục 10.2, ST-05, MD-10): vô hiệu hoá / xoá tài khoản (chờ 30 ngày - `ACCOUNT_DELETION_GRACE_MS`
 * của auth-service). Xoá bắt gõ lại tên đăng nhập trong `ConfirmDialog`. "Tải dữ liệu của tôi" là P8 ⇒ "Sắp có".
 */
export default function PrivacyPage() {
  const { data: session, status } = useSession();
  const stepUp = useStepUp();
  const username = (session?.user as { name?: string | null } | undefined)?.name || '';
  const { ask, dialog } = useConfirm();
  const [msg, setMsg] = useState<Msg>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  // Chỉ tài khoản chủ sở hữu có mật khẩu; tài khoản khác gõ lại tên đăng nhập (kèm mã 2FA nếu đã bật). null = chưa rõ.
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [typedName, setTypedName] = useState('');

  const load = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('profile/get');
    if (!ok || signal?.aborted) return;
    setHasPassword(data.hasPassword === true);
  }, []);
  useLoader(load, status === 'authenticated');

  const ready = hasPassword
    ? !!password
    : hasPassword === false && !!username && typedName === username;
  const submit = (label: string, action: 'account/deactivate' | 'account/delete') =>
    stepUp.run(label, (token) =>
      post(action, hasPassword ? { password } : { confirmUsername: typedName, stepUp: token })
    );

  const fail = (error: unknown) =>
    setMsg({
      kind: 'error',
      text:
        error === 'invalid_credentials'
          ? 'Mật khẩu không đúng.'
          : error === 'owner_cannot_self_delete'
            ? 'Tài khoản chủ sở hữu không tự xoá được.'
            : 'Không thực hiện được.',
    });

  const deactivate = () =>
    ask({
      title: 'Vô hiệu hoá tài khoản?',
      body: 'Bạn sẽ bị đăng xuất ngay; đăng nhập lại bất cứ lúc nào để khôi phục.',
      confirmLabel: 'Vô hiệu hoá',
      danger: true,
      run: async () => {
        setBusy(true);
        const r = await submit('Vô hiệu hoá tài khoản', 'account/deactivate');
        setBusy(false);
        if (!r) return;
        if (!r.ok) return fail(r.data.error);
        await signOut({ callbackUrl: '/' });
      },
    });

  const deleteAccount = () =>
    ask({
      title: 'Xoá vĩnh viễn tài khoản?',
      body: (
        <>
          Tài khoản bị vô hiệu hoá ngay và sẽ bị <strong>xoá sau 30 ngày</strong>. Đăng nhập lại
          trước hạn để huỷ; quá hạn không khôi phục được.
        </>
      ),
      confirmLabel: 'Xoá tài khoản',
      danger: true,
      requireText: username,
      run: async () => {
        setBusy(true);
        const r = await submit('Xoá tài khoản', 'account/delete');
        setBusy(false);
        if (!r) return;
        if (!r.ok) return fail(r.data.error);
        await signOut({ callbackUrl: '/' });
      },
    });

  return (
    <SettingsLayout
      active="privacy"
      title="Quyền riêng tư"
      description="Dữ liệu của bạn và quyền dừng sử dụng tài khoản."
    >
      {msg && (
        <div className="mb-4">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}
      <div className="space-y-6">
        <ComingSoon>
          Tải dữ liệu của tôi: một tệp chứa hồ sơ, bài viết và nhật ký bảo mật của bạn.
        </ComingSoon>

        <Section
          id="xoa-tai-khoan"
          title="Vùng nguy hiểm"
          tone="danger"
          hint={
            hasPassword
              ? 'Cả hai thao tác đòi mật khẩu hiện tại và sẽ đăng xuất bạn ngay.'
              : 'Gõ lại tên đăng nhập để xác nhận. Cả hai thao tác sẽ đăng xuất bạn ngay.'
          }
        >
          <div className="max-w-sm">
            {hasPassword ? (
              <Input
                id="danger-pw"
                type="password"
                label="Mật khẩu hiện tại"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            ) : (
              <Input
                id="danger-name"
                label={`Gõ "${username}" để xác nhận`}
                value={typedName}
                onChange={(e) => setTypedName(e.target.value.trim())}
                autoComplete="off"
              />
            )}
          </div>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row">
            <div className="flex-1">
              <p className="text-sm font-medium text-fg">Vô hiệu hoá tài khoản</p>
              <p className="mt-0.5 text-sm text-fg-muted">
                Ẩn tài khoản tạm thời. Đăng nhập lại bất cứ lúc nào để khôi phục.
              </p>
              <Button
                variant="secondary"
                className="mt-2"
                onClick={deactivate}
                disabled={busy || !ready}
              >
                Vô hiệu hoá
              </Button>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-danger">Xoá vĩnh viễn</p>
              <p className="mt-0.5 text-sm text-fg-muted">
                Hẹn xoá sau 30 ngày. Đăng nhập lại trước hạn để huỷ.
              </p>
              <Button
                variant="danger"
                className="mt-2"
                onClick={deleteAccount}
                disabled={busy || !ready || !username}
              >
                Xoá tài khoản
              </Button>
            </div>
          </div>
        </Section>
      </div>
      {dialog}
      {stepUp.dialog}
    </SettingsLayout>
  );
}
