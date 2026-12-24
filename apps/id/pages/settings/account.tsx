import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Button, Input } from '@tsumind/ui';
import { emailGraceRemainingMs, isRole, ROLE_LABEL } from '@tsumind/types';

import { Notice } from '../../../frontend-main/components/AuthShell';
import { formatDateVN } from '../../../frontend-main/lib/format';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import { useStepUp } from '../../../frontend-main/components/StepUpDialog';
import SettingsLayout, { Section } from '../../components/SettingsLayout';
import { post, saveError, SESSION_EXPIRED, type Msg } from '../../lib/accountApi';

/**
 * Tài khoản (TDD v2 mục 10.2, ST-03): email + trạng thái xác minh, đổi email (luồng có sẵn: xác minh địa chỉ mới, báo
 * về địa chỉ cũ), tên đăng nhập + vai trò CHỈ ĐỌC. Bí danh email (`EmailAliases`) cố ý ở lại `apps/console`: đó là
 * công cụ quản trị tên miền chỉ OWNER dùng, không phải thuộc tính tài khoản của người dùng thường.
 */
type Account = {
  username: string;
  email: string;
  role: string;
  emailVerified: boolean;
  hasPassword: boolean;
  createdAt: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const ReadOnlyRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
    <dt className="text-sm text-fg-muted">{label}</dt>
    <dd className="text-sm text-fg">{value}</dd>
  </div>
);

export default function AccountPage() {
  const { status } = useSession();
  const stepUp = useStepUp();
  const [msg, setMsg] = useState<Msg>(null);
  const [acc, setAcc] = useState<Account | null>(null);

  const [sendingCode, setSendingCode] = useState(false);
  const [confirmingCode, setConfirmingCode] = useState(false);
  /// Đã gửi mã trong PHIÊN xem trang này chưa - chỉ quyết định có hiện ô nhập; máy chủ vẫn là nơi duy nhất quyết định
  /// mã có hợp lệ không.
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('profile/get');
    if (!ok || signal?.aborted) return;
    setAcc(data as unknown as Account);
  }, []);

  useLoader(load, status === 'authenticated');

  /**
   * Bước 1 - xin mã. Ba lớp chặn ở máy chủ có ba thông điệp KHÁC NHAU: "đợi một phút" và "hết lượt hôm nay" dẫn tới
   * hai hành động ngược nhau.
   */
  const sendVerifyCode = async () => {
    setSendingCode(true);
    const { ok, status: httpStatus, data } = await post('verify/code/send');
    setSendingCode(false);
    if (!ok) {
      const err = String(data.error || '');
      setMsg({
        kind: 'error',
        text:
          err === 'too_soon'
            ? `Vừa gửi một mã rồi. Đợi ${data.retryAfterSec ?? 60} giây rồi thử lại.`
            : err === 'daily_cap'
              ? `Đã hết lượt gửi mã hôm nay (tối đa ${data.cap} lần). Thử lại vào ngày mai, hoặc dùng mã đã gửi nếu còn hiệu lực.`
              : saveError(httpStatus),
      });
      return;
    }
    if (data.alreadyVerified) {
      setMsg({ kind: 'ok', text: 'Tài khoản này đã xác minh rồi.' });
      load();
      return;
    }
    setCodeSent(true);
    setMsg({
      kind: 'ok',
      text: `Đã gửi mã 6 số tới ${acc?.email ?? 'email của bạn'}. Kiểm tra hộp thư (kể cả mục spam). Mã có hiệu lực ${
        data.ttlMinutes ?? 10
      } phút; còn ${data.remainingToday ?? 0} lượt gửi hôm nay.`,
    });
  };

  /** Bước 2 - gõ lại mã. */
  const confirmVerifyCode = async () => {
    setConfirmingCode(true);
    const { ok, status: httpStatus, data } = await post('verify/code/confirm', { code });
    setConfirmingCode(false);
    if (!ok) {
      const err = String(data.error || '');
      setMsg({
        kind: 'error',
        text:
          err === 'wrong_code'
            ? `Mã không đúng. Còn ${data.attemptsLeft ?? 0} lần thử.`
            : err === 'too_many_attempts'
              ? 'Đã nhập sai quá số lần cho phép. Mã này không dùng được nữa - xin một mã mới.'
              : err === 'expired'
                ? 'Mã đã hết hạn. Xin một mã mới.'
                : err === 'no_code'
                  ? 'Không có mã nào đang chờ. Bấm "Gửi mã xác minh" trước.'
                  : err === 'bad_code'
                    ? 'Mã gồm đúng 6 chữ số.'
                    : saveError(httpStatus),
      });
      return;
    }
    setCode('');
    setCodeSent(false);
    setMsg({ kind: 'ok', text: 'Đã xác minh tài khoản.' });
    load();
  };

  const changeEmail = async () => {
    setChangingEmail(true);
    const r = await stepUp.run('Đổi email', (token) =>
      post('email/change', { newEmail, password: emailPassword, stepUp: token })
    );
    setChangingEmail(false);
    if (!r) return;
    const { ok, status: httpStatus, data } = r;
    if (!ok) {
      const err = String(data.error || '');
      let text = 'Không gửi được yêu cầu. Hãy thử lại.';
      if (httpStatus === 401) {
        text = err === 'invalid_credentials' ? 'Mật khẩu không đúng.' : SESSION_EXPIRED;
      } else if (err === 'totp_not_enabled') {
        text = 'Hãy bật xác thực hai bước ở trang Bảo mật trước khi đổi email.';
      } else if (err === 'invalid_email') {
        text = 'Địa chỉ email mới không hợp lệ.';
      } else if (err === 'same_email') {
        text = 'Địa chỉ mới trùng với địa chỉ hiện tại.';
      }
      setMsg({ kind: 'error', text });
      return;
    }
    setNewEmail('');
    setEmailPassword('');
    // Cố ý KHÔNG nói địa chỉ mới có bị chiếm hay không: phản hồi giống nhau để trang này không thành công cụ dò xem ai
    // đã đăng ký. Backend gửi cảnh báo cho địa chỉ đó nếu nó đã có chủ.
    setMsg({
      kind: 'ok',
      text: 'Đã gửi thư xác nhận tới địa chỉ mới. Mở thư và bấm liên kết để hoàn tất - email chỉ đổi SAU khi bạn xác nhận.',
    });
  };

  const graceRemainingMs =
    acc && !acc.emailVerified ? emailGraceRemainingMs(null, acc.createdAt) : 0;
  const graceDays = Math.ceil(graceRemainingMs / DAY_MS);

  return (
    <SettingsLayout
      active="account"
      title="Tài khoản"
      description="Email nhận thư khôi phục và thông tin định danh của tài khoản."
    >
      {msg && (
        <div className="mb-4">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}
      <div className="space-y-6">
        <Section
          title="Email và xác minh"
          hint="Địa chỉ này nhận thư khôi phục tài khoản. Đổi email phải xác minh địa chỉ mới TRƯỚC khi thay."
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-fg">{acc?.email ?? '…'}</span>
              {acc &&
                (acc.emailVerified ? (
                  <span className="inline-flex items-center rounded-full bg-success-tint px-2.5 py-1 text-xs font-medium text-success-ink">
                    Đã xác minh
                  </span>
                ) : graceRemainingMs > 0 ? (
                  <span className="inline-flex items-center rounded-full bg-warning-tint px-2.5 py-1 text-xs font-medium text-warning-ink">
                    Chưa xác minh · còn {graceDays} ngày ân hạn
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-danger-tint px-2.5 py-1 text-xs font-medium text-danger-ink">
                    Chưa xác minh · quá hạn
                  </span>
                ))}
            </div>

            {acc && !acc.emailVerified && (
              <div className="rounded-md border border-line bg-canvas p-3">
                <p className="text-sm text-fg-muted">
                  {graceRemainingMs > 0
                    ? `Xác minh email trong ${graceDays} ngày tới. Hết ân hạn, ứng dụng đăng nhập bằng tài khoản TsuMIND có thể hạn chế tài khoản này tới khi bạn xác minh.`
                    : 'Quá thời gian ân hạn: ứng dụng đăng nhập bằng tài khoản TsuMIND có thể hạn chế tài khoản này tới khi bạn xác minh email.'}
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <Button onClick={sendVerifyCode} disabled={sendingCode} variant="secondary">
                    {sendingCode ? 'Đang gửi…' : codeSent ? 'Gửi lại mã' : 'Xác minh tài khoản'}
                  </Button>
                  {/* Ô nhập chỉ hiện SAU khi đã gửi mã: hiện sẵn là mời gõ vào một ô chưa có gì để gõ. */}
                  {codeSent && (
                    <div className="flex items-end gap-2">
                      <Input
                        label="Mã 6 số"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={7}
                        placeholder="123456"
                        className="w-32 font-mono tracking-widest"
                      />
                      <Button
                        onClick={confirmVerifyCode}
                        disabled={confirmingCode || code.replace(/\s/g, '').length < 6}
                      >
                        {confirmingCode ? 'Đang kiểm…' : 'Xác minh'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Section>

        <Section
          title="Đổi email"
          hint="Thư xác nhận gửi tới địa chỉ MỚI; email chỉ đổi sau khi bạn bấm liên kết trong thư. Đổi email sẽ đăng xuất mọi thiết bị."
        >
          <div className="space-y-4">
            <Input
              label="Email mới"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              autoComplete="email"
            />
            {acc?.hasPassword ? (
              <Input
                label="Mật khẩu hiện tại"
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                autoComplete="current-password"
              />
            ) : (
              <p className="text-sm text-fg-muted">
                Cần bật{' '}
                <a className="text-link underline" href="/settings/security">
                  xác thực hai bước
                </a>{' '}
                trước; mã xác thực dùng để xác nhận chính chủ.
              </p>
            )}
            <Button
              onClick={changeEmail}
              disabled={changingEmail || !newEmail || (!!acc?.hasPassword && !emailPassword)}
            >
              {changingEmail ? 'Đang gửi…' : 'Gửi thư xác nhận đổi email'}
            </Button>
          </div>
        </Section>

        <Section title="Thông tin tài khoản">
          <dl className="divide-y divide-line">
            <ReadOnlyRow label="Tên đăng nhập" value={acc ? `@${acc.username}` : '…'} />
            <ReadOnlyRow
              label="Vai trò"
              value={acc ? (isRole(acc.role) ? ROLE_LABEL[acc.role] : acc.role) : '…'}
            />
            <ReadOnlyRow label="Ngày tạo" value={acc ? formatDateVN(acc.createdAt) : '…'} />
          </dl>
          <p className="mt-3 text-sm text-fg-muted">
            Tên đăng nhập là định danh cố định. Vai trò do chủ hệ thống cấp.
          </p>
        </Section>
      </div>
      {stepUp.dialog}
    </SettingsLayout>
  );
}
