import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { startRegistration } from '@simplewebauthn/browser';
import { Badge, Button, Input } from '@tsumind/ui';

import { Notice } from '../../../frontend-main/components/AuthShell';
import { formatDateVN } from '../../../frontend-main/lib/format';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import { useStepUp } from '../../../frontend-main/components/StepUpDialog';
import { SecurityPosture, type Posture } from '../../../frontend-main/components/SecurityPosture';
import { LinkedAccounts } from '../../../frontend-main/components/LinkedAccounts';
import { QrPush } from '../../../frontend-main/components/QrPush';
import SettingsLayout, { Section } from '../../components/SettingsLayout';
import { TotpSetupDialog } from '../../components/TotpSetupDialog';
import { passwordError, post, type Msg } from '../../lib/accountApi';
import { useConfirm } from '../../lib/useConfirm';

/**
 * Bảo mật (TDD v2 mục 10.2, ST-05/ST-07): mức an toàn, mật khẩu, passkey, TOTP + mã dự phòng, tài khoản liên kết.
 * Phiên, nhật ký và vùng nguy hiểm đã tách sang `/settings/sessions`, `/settings/activity`, `/settings/privacy`.
 *
 * Không có trang này thì 2FA và passkey tồn tại ở tầng API mà không ai bật được - tức là mã chết trông như lớp phòng
 * thủ. Mọi thao tác hạ bảo mật (xoá passkey, tắt 2FA, tạo lại mã dự phòng) hỏi bằng `ConfirmDialog` rồi step-up.
 */

type Passkey = {
  id: string;
  label: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  /** TM5b (ADR-0006): khoá buộc vào tên miền CŨ - vẫn dùng được, nhưng nên tạo lại trên tên mới. */
  legacyRp?: boolean;
  rpId?: string | null;
};

export default function SecurityPage() {
  const { status, update } = useSession();
  const [msg, setMsg] = useState<Msg>(null);
  const stepUp = useStepUp();
  const { ask, dialog } = useConfirm();
  // P1.1: "Mức an toàn" - sự kiện thô từ auth-service; null = chưa nạp xong.
  const [posture, setPosture] = useState<Posture | null>(null);

  // --- Mật khẩu ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changing, setChanging] = useState(false);

  // --- 2FA ---
  const [setupUri, setSetupUri] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  // Hộp bật TOTP / hiện mã dự phòng (MD-09); `null` = đóng.
  const [totpDialog, setTotpDialog] = useState<'setup' | 'codes' | null>(null);
  const [disablePw, setDisablePw] = useState('');

  // --- Passkey ---
  const [keys, setKeys] = useState<Passkey[]>([]);
  const [label, setLabel] = useState('');

  const refreshKeys = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('passkey/list');
    if (signal?.aborted) return;
    if (ok && Array.isArray(data)) setKeys(data as unknown as Passkey[]);
  }, []);

  const refreshPosture = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('security/posture');
    if (signal?.aborted) return;
    if (ok) setPosture(data as unknown as Posture);
  }, []);

  useLoader(refreshPosture, status === 'authenticated');
  useLoader(refreshKeys, status === 'authenticated');

  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      setMsg({ kind: 'error', text: 'Hai ô mật khẩu mới không khớp nhau.' });
      return;
    }
    setChanging(true);
    const r = await stepUp.run('Đổi mật khẩu', (token) =>
      post('password/change', { currentPassword, newPassword, stepUp: token })
    );
    setChanging(false);
    if (!r) return;
    const { ok, status: httpStatus, data } = r;
    if (!ok) {
      setMsg({
        kind: 'error',
        text: passwordError(httpStatus, String(data.error || ''), String(data.detail || '')),
      });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    // BẮT BUỘC. Đổi mật khẩu tăng `sessionVersion` để đá mọi phiên khác ra, mà phiên đang thao tác cũng mang số cũ -
    // không nâng nó lên thì chính người vừa đổi bị đăng xuất ngay. Đọc lại TỪ DB qua session-state.
    await update();
    setMsg({
      kind: 'ok',
      text: 'Đã đổi mật khẩu. Mọi thiết bị khác đang đăng nhập đã bị đăng xuất.',
    });
    refreshPosture();
  };

  const startTotp = async () => {
    const { ok, data } = await post('totp/setup');
    if (!ok) {
      setMsg({ kind: 'error', text: 'Không bắt đầu được. Có thể 2FA đã bật rồi.' });
      return;
    }
    setSetupUri(String(data.uri || ''));
    setSetupSecret(String(data.secret || ''));
    setBackupCodes([]);
    setMsg(null);
    setTotpDialog('setup');
  };

  const confirmTotp = async (code: string): Promise<string | null> => {
    const { ok, data } = await post('totp/confirm', { code });
    if (!ok) return 'Mã không đúng. Hãy thử mã mới nhất trên ứng dụng.';
    setBackupCodes((data.backupCodes as string[]) || []);
    refreshPosture();
    return null;
  };

  // Đóng hộp: bỏ khoá và mã dự phòng khỏi bộ nhớ trang - chúng không được hiện lại.
  const closeTotpDialog = () => {
    const done = backupCodes.length > 0;
    const mode = totpDialog;
    setTotpDialog(null);
    setSetupUri('');
    setSetupSecret('');
    setBackupCodes([]);
    if (done)
      setMsg({
        kind: 'ok',
        text: mode === 'codes' ? 'Đã tạo bộ mã dự phòng mới.' : 'Đã bật xác thực hai bước.',
      });
  };

  const disableTotp = () =>
    ask({
      title: 'Tắt xác thực hai bước?',
      body: 'Các thao tác nhạy cảm sẽ không cần mã 6 chữ số nữa. Mã dự phòng còn lại hết hiệu lực.',
      confirmLabel: 'Tắt 2FA',
      danger: true,
      run: async () => {
        const r = await stepUp.run('Tắt xác thực hai bước', (token) =>
          post('totp/disable', { password: disablePw, stepUp: token })
        );
        if (!r) return;
        setDisablePw('');
        if (r.ok) refreshPosture();
        setMsg(
          r.ok
            ? { kind: 'ok', text: 'Đã tắt xác thực hai bước.' }
            : {
                kind: 'error',
                text:
                  r.data.error === 'invalid_credentials'
                    ? 'Mật khẩu không đúng.'
                    : 'Chưa tắt được. Hãy thử lại.',
              }
        );
      },
    });

  const addPasskey = async () => {
    try {
      const { ok, data } = await post('passkey/register-options');
      if (!ok) throw new Error('options');
      const attestation = await startRegistration({
        optionsJSON: data.options as Parameters<typeof startRegistration>[0]['optionsJSON'],
      });
      const verify = await post('passkey/register-verify', {
        challengeId: data.challengeId,
        response: attestation,
        label,
      });
      if (!verify.ok) throw new Error('verify');
      setLabel('');
      setMsg({ kind: 'ok', text: 'Đã thêm passkey.' });
      refreshKeys();
      refreshPosture();
    } catch (err) {
      const name = (err as { name?: string })?.name;
      // Huỷ trên hộp thoại hệ điều hành không phải lỗi.
      if (name !== 'NotAllowedError' && name !== 'AbortError') {
        setMsg({ kind: 'error', text: 'Không thêm được passkey trên thiết bị này.' });
      }
    }
  };

  const removePasskey = (k: Passkey) =>
    ask({
      title: 'Xoá passkey?',
      body: `Passkey "${k.label || 'Không đặt tên'}" sẽ không đăng nhập được nữa.`,
      confirmLabel: 'Xoá passkey',
      danger: true,
      run: async () => {
        const r = await stepUp.run('Xoá passkey', (token) =>
          post('passkey/delete', { id: k.id, stepUp: token })
        );
        if (!r) return;
        refreshKeys();
        refreshPosture();
      },
    });

  // P1.3: tạo lại mã dự phòng - bộ cũ hết hiệu lực ngay; luôn đòi step-up.
  const regenerateBackupCodes = () =>
    ask({
      title: 'Tạo bộ mã dự phòng mới?',
      body: 'Mọi mã cũ (kể cả mã chưa dùng) hết hiệu lực ngay.',
      confirmLabel: 'Tạo mã mới',
      run: async () => {
        const r = await stepUp.run('Tạo lại mã dự phòng', (token) =>
          post('totp/backup-codes', { stepUp: token })
        );
        if (!r) return;
        if (!r.ok) {
          setMsg({ kind: 'error', text: 'Không tạo được mã mới. Hãy thử lại.' });
          return;
        }
        setBackupCodes((r.data.backupCodes as string[]) || []);
        setTotpDialog('codes');
        refreshPosture();
      },
    });

  return (
    <SettingsLayout
      active="security"
      title="Bảo mật"
      description="Passkey chống được trang giả mạo; mật khẩu và mã 2FA thì không, vì cả hai đều gõ lại được vào một trang giả."
    >
      {msg && (
        <div className="mb-4">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}
      <div className="flex flex-col gap-5">
        <SecurityPosture
          posture={posture}
          onEnableTotp={startTotp}
          onRegenerateBackupCodes={regenerateBackupCodes}
        />
        {/* Chỉ tài khoản chủ sở hữu còn mật khẩu (auth-service `loginGate.ts`). */}
        {posture?.password.set && (
          <Section
            title="Đổi mật khẩu"
            id="mat-khau"
            hint="Phải nhập mật khẩu hiện tại. Một phiên bị đánh cắp không được phép đủ để đổi mật khẩu."
          >
            <div className="space-y-4">
              <Input
                label="Mật khẩu hiện tại"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
              <Input
                label="Mật khẩu mới"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
              <Input
                label="Nhập lại mật khẩu mới"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
              <Button
                onClick={changePassword}
                disabled={changing || !currentPassword || !newPassword}
              >
                {changing ? 'Đang đổi…' : 'Đổi mật khẩu'}
              </Button>
            </div>
          </Section>
        )}

        <Section title="Đăng nhập trên điện thoại bằng mã QR" id="qr">
          <QrPush />
        </Section>
        <Section title="Passkey" id="passkey">
          {keys.length === 0 ? (
            <p className="text-sm text-fg-muted">Chưa có passkey nào.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {keys.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-fg">
                      {k.label || 'Không đặt tên'}
                      {k.legacyRp && (
                        <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-xs text-fg-muted">
                          tạo trên {k.rpId || 'tên miền cũ'}
                        </span>
                      )}
                    </p>
                    {k.legacyRp && (
                      <p className="text-xs text-fg-muted">
                        Passkey này buộc vào tên miền cũ: vẫn đăng nhập được (trừ Firefox). Bấm
                        &quot;Thêm passkey&quot; để tạo khoá mới rồi xoá khoá này.
                      </p>
                    )}
                    <p className="text-xs text-fg-muted">
                      Thêm ngày {formatDateVN(k.createdAt)}
                      {k.lastUsedAt
                        ? ` · dùng lần cuối ${formatDateVN(k.lastUsedAt)}`
                        : ' · chưa dùng lần nào'}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removePasskey(k)}>
                    Xoá
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex items-end gap-2">
            <Input
              id="passkey-label"
              label="Tên thiết bị"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="MacBook cơ quan"
              className="flex-1"
            />
            <Button onClick={addPasskey} className="shrink-0 whitespace-nowrap">
              Thêm passkey
            </Button>
          </div>
        </Section>

        <Section title="Xác thực hai bước (TOTP)">
          {!posture ? (
            // Chưa biết trạng thái: không vẽ nút Bật lẫn form Tắt (trước đây vẽ CẢ HAI cùng lúc, đọc như mâu thuẫn
            // với dòng "Đạt" ở Mức an toàn).
            <p className="text-sm text-fg-muted">Đang tải trạng thái…</p>
          ) : posture.totp ? (
            <>
              <p className="text-sm text-fg-secondary">
                <Badge tone="success">Đang bật</Badge> Các thao tác nhạy cảm cần thêm mã 6 chữ số từ
                ứng dụng xác thực.
              </p>
              <div className="mt-6 border-t border-line pt-4">
                <p className="text-sm text-fg-muted">
                  Còn {posture.backupCodesRemaining ?? 0} mã dự phòng chưa dùng.
                </p>
                <Button variant="secondary" className="mt-2" onClick={regenerateBackupCodes}>
                  Tạo lại mã dự phòng
                </Button>
              </div>
              <div className="mt-6 border-t border-line pt-4">
                <p className="text-sm text-fg-muted">Tắt xác thực hai bước</p>
                <div className="mt-2 flex items-end gap-2">
                  {posture.password.set && (
                    <Input
                      id="disable-pw"
                      type="password"
                      label="Mật khẩu hiện tại"
                      value={disablePw}
                      onChange={(e) => setDisablePw(e.target.value)}
                      autoComplete="current-password"
                      className="flex-1"
                    />
                  )}
                  <Button variant="ghost" onClick={disableTotp}>
                    Tắt 2FA
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-fg-secondary">
                Thêm một mã dùng một lần từ ứng dụng xác thực cho các thao tác nhạy cảm, như đổi
                email hay xoá passkey.
              </p>
              <Button variant="secondary" className="mt-4" onClick={startTotp}>
                Bật xác thực hai bước
              </Button>
            </>
          )}
        </Section>

        <Section title="Tài khoản liên kết" id="lien-ket">
          <p className="mb-3 text-sm text-fg-muted">
            Đăng nhập bằng Google hoặc GitHub vào chính tài khoản này, kể cả khi email ở đó khác
            email tài khoản.
          </p>
          <LinkedAccounts post={post} stepUp={stepUp} setMsg={setMsg} onChanged={refreshPosture} />
        </Section>
      </div>
      {dialog}
      {stepUp.dialog}
      <TotpSetupDialog
        open={totpDialog !== null}
        mode={totpDialog ?? 'setup'}
        uri={setupUri}
        secret={setupSecret}
        codes={backupCodes}
        onVerify={confirmTotp}
        onClose={closeTotpDialog}
      />
    </SettingsLayout>
  );
}
