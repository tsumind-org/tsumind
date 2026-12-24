import React, { useCallback, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { Button, Input } from '@tsumind/ui';

import { Notice } from '../../../frontend-main/components/AuthShell';
import SettingsLayout, { Section } from '../../components/SettingsLayout';
import { post, type Msg } from '../../lib/accountApi';
import { useConfirm } from '../../lib/useConfirm';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import { useStepUp } from '../../../frontend-main/components/StepUpDialog';

/**
 * Quyền riêng tư (TDD v2 mục 10.2, ST-05, MD-10): vô hiệu hoá / xoá tài khoản (chờ 30 ngày - `ACCOUNT_DELETION_GRACE_MS`
 * của auth-service). Xoá bắt gõ lại tên đăng nhập trong `ConfirmDialog`. "Tải dữ liệu của tôi" lưu thẳng một tệp JSON.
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
  const [exportConfirm, setExportConfirm] = useState('');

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

  const exportReady = hasPassword
    ? !!exportConfirm
    : hasPassword === false && !!username && exportConfirm === username;
  const exportData = async () => {
    setBusy(true);
    setMsg(null);
    const r = await stepUp
      .run('Tải dữ liệu của tôi', (token) =>
        post('account/export', {
          ...(hasPassword ? { password: exportConfirm } : { confirmUsername: exportConfirm }),
          stepUp: token,
        })
      )
      .catch(() => 'offline' as const)
      .finally(() => setBusy(false));
    if (!r) return;
    if (r === 'offline') {
      setMsg({ kind: 'error', text: 'Không kết nối được. Hãy kiểm tra mạng rồi thử lại.' });
      return;
    }
    if (r.status === 429) {
      const daily = r.data.error === 'export_daily_limit';
      setMsg({
        kind: 'error',
        text: daily
          ? 'Mỗi ngày chỉ tải được 3 lần. Hãy thử lại vào ngày mai.'
          : 'Bạn thao tác quá nhanh. Hãy thử lại sau một phút.',
      });
      return;
    }
    if (!r.ok) return fail(r.data.error);
    // `post()` đổi JSON hỏng thành {}: không kiểm thì người dùng nhận tệp rỗng mà tưởng đã có bản sao.
    if (r.data.format !== 'tsumind-account-export') {
      setMsg({ kind: 'error', text: 'Tệp tải về không đầy đủ. Hãy thử lại.' });
      return;
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsumind-${username}.json`;
    a.click();
    // Thu hồi ngay sau click() thì Safari có thể chưa kịp đọc tệp.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setExportConfirm('');
    setMsg({ kind: 'ok', text: 'Đã tạo tệp dữ liệu. Hãy cất ở nơi chỉ bạn mở được.' });
  };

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
        <Section
          id="tai-du-lieu"
          title="Tải dữ liệu của tôi"
          hint="Một tệp JSON gồm hồ sơ, cách đăng nhập, ứng dụng kết nối, nhật ký bảo mật, bài viết, danh sách tệp và báo cáo bạn đã gửi. Không có mật khẩu hay khoá bí mật."
        >
          <div className="max-w-sm">
            <Input
              id="export-confirm"
              type={hasPassword ? 'password' : 'text'}
              label={hasPassword ? 'Mật khẩu hiện tại' : `Gõ "${username}" để xác nhận`}
              value={exportConfirm}
              onChange={(e) =>
                setExportConfirm(hasPassword ? e.target.value : e.target.value.trim())
              }
              autoComplete={hasPassword ? 'current-password' : 'off'}
            />
          </div>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={exportData}
            disabled={busy || !exportReady}
          >
            Tải dữ liệu
          </Button>
        </Section>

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
