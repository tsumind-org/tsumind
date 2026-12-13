import React, { useState } from 'react';
import { Button, Input, Modal } from '@tsumind/ui';

import { QrSvg } from '../../frontend-main/components/QrSvg';
import { Notice } from '../../frontend-main/components/AuthShell';

/**
 * Bật xác thực hai bước trong MỘT hộp thoại ba bước (TDD v2 MD-09): quét QR → nhập mã → lưu mã dự phòng.
 *
 * Trước đây luồng nằm trơn giữa trang, chỉ in khoá và chuỗi `otpauth://` dạng chữ (không có ảnh QR) và mười mã dự
 * phòng hiện xong là xong - không gì bắt người dùng dừng lại lưu. Mã dự phòng chỉ hiện MỘT LẦN và là đường duy nhất
 * cứu tài khoản khi mất điện thoại, nên bước cuối KHOÁ nút "Xong" tới khi tích "đã lưu", và Escape/bấm nền ở bước đó
 * không đóng hộp (nút "Xong" vẫn tới được bằng Tab, nên không ai bị kẹt).
 *
 * Hộp chỉ vẽ; gọi API ở trang (`onVerify`). `mode="codes"` dùng lại bước cuối cho "Tạo lại mã dự phòng".
 *
 * QR vẽ SVG inline tại chỗ (`QrSvg`): bí mật TOTP không bao giờ đi tới dịch vụ QR bên ngoài, hợp CSP `img-src 'self'`.
 */
export type TotpSetupDialogProps = {
  open: boolean;
  mode: 'setup' | 'codes';
  /** `otpauth://` từ `totp/setup` (chỉ `mode="setup"`). */
  uri: string;
  secret: string;
  /** Mã dự phòng đã có (luồng tạo lại) - với luồng bật, trang truyền vào sau khi `onVerify` thành công. */
  codes: string[];
  /** Gửi mã 6 chữ số; trả chuỗi lỗi để hiện trong hộp, hoặc `null` khi đã bật. */
  onVerify: (code: string) => Promise<string | null>;
  /** Huỷ ở bước 1-2 (2FA CHƯA bật) hoặc "Xong" ở bước cuối. */
  onClose: () => void;
};

const STEP_LABEL = ['Quét mã QR', 'Nhập mã xác nhận', 'Lưu mã dự phòng'] as const;

export function TotpSetupDialog({
  open,
  mode,
  uri,
  secret,
  codes,
  onVerify,
  onClose,
}: TotpSetupDialogProps) {
  const [step, setStep] = useState(0);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  // Đặt lại trạng thái mỗi lần mở - chỉnh trong render (so với lần trước), không trong effect (react-hooks 7).
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setStep(mode === 'codes' ? 2 : 0);
      setCode('');
      setError('');
      setBusy(false);
      setSaved(false);
      setCopied(false);
    }
  }

  // Sang bước nhập mã thì đưa con trỏ vào ô mã (thay `autoFocus` - jsx-a11y): người dùng vừa bấm "Tiếp", biết mình đang ở đâu.
  const next = () => {
    setStep(1);
    requestAnimationFrame(() => document.getElementById('totp-code')?.focus());
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(c)) {
      setError('Nhập đủ 6 chữ số đang hiện trên ứng dụng xác thực.');
      return;
    }
    setBusy(true);
    setError('');
    let err: string | null;
    try {
      err = await onVerify(c);
    } catch {
      // Lỗi mạng: KHÔNG để `busy` kẹt ở true - khi đó Huỷ/Quay lại/Xác nhận đều tắt và hộp không thoát được.
      err = 'Không kết nối được máy chủ. Hãy thử lại.';
    } finally {
      setBusy(false);
    }
    if (err) {
      setError(err);
      return;
    }
    setStep(2);
  };

  const codesText = codes.join('\n');
  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(codesText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const downloadCodes = () => {
    const blob = new Blob([`Mã dự phòng TsuMIND - mỗi mã dùng một lần.\n\n${codesText}\n`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tsumind-ma-du-phong.txt';
    a.click();
    // Thu hồi ở lượt sau: thu hồi ngay sau `click()` có trình duyệt huỷ luôn lượt tải.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  // Bước cuối: chưa tích "đã lưu" thì Escape/bấm nền không đóng - mã chỉ hiện một lần.
  const close = () => {
    if (busy) return;
    if (step === 2 && !saved) return;
    onClose();
  };

  const total = mode === 'codes' ? 1 : 3;
  const index = mode === 'codes' ? 1 : step + 1;
  const title =
    mode === 'codes' ? 'Bộ mã dự phòng mới' : `Bật xác thực hai bước - bước ${index}/${total}`;

  return (
    <Modal open={open} onClose={close} title={title} closeButton={false}>
      {mode === 'setup' && (
        <ol className="mb-4 flex gap-2 text-xs" aria-label="Các bước">
          {STEP_LABEL.map((label, i) => (
            <li
              key={label}
              aria-current={i === step ? 'step' : undefined}
              className={`flex-1 border-t-2 pt-1.5 ${
                i <= step ? 'border-primary text-fg' : 'border-line text-fg-muted'
              }`}
            >
              {label}
            </li>
          ))}
        </ol>
      )}

      {step === 0 && (
        <>
          <p>
            Mở ứng dụng xác thực (Google Authenticator, Microsoft Authenticator, 2FAS, Aegis…) và
            quét mã dưới đây.
          </p>
          <div className="mx-auto mt-4 w-48 rounded-md border border-line p-2">
            <QrSvg value={uri} label="Mã QR thêm tài khoản vào ứng dụng xác thực" size={176} />
          </div>
          <p className="mt-4">Không quét được? Nhập tay khoá này:</p>
          <p className="mt-1 break-all rounded-md bg-subtle px-3 py-2 font-mono text-xs text-fg">
            {secret}
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={close}>
              Huỷ
            </Button>
            <Button onClick={next}>Tiếp</Button>
          </div>
        </>
      )}

      {step === 1 && (
        <form onSubmit={verify} noValidate>
          <p>Nhập mã 6 chữ số ứng dụng đang hiện cho TsuMIND.</p>
          <Input
            id="totp-code"
            className="mt-4"
            label="Mã 6 chữ số"
            value={code}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
          />
          {error && (
            <p className="mt-2 text-sm text-danger-ink" role="alert">
              {error}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setStep(0)} disabled={busy}>
              Quay lại
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Đang kiểm…' : 'Xác nhận'}
            </Button>
          </div>
        </form>
      )}

      {step === 2 && (
        <>
          {mode === 'setup' && <Notice kind="ok">Đã bật xác thực hai bước.</Notice>}
          <p className={mode === 'setup' ? 'mt-3' : undefined}>
            Lưu mười mã dự phòng này ở nơi an toàn. Chúng chỉ hiện <strong>một lần</strong>, mỗi mã
            dùng được một lần, và là thứ duy nhất cứu được tài khoản nếu bạn mất điện thoại.
            {mode === 'codes' && ' Bộ mã cũ đã hết hiệu lực.'}
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-sm text-fg">
            {codes.map((c) => (
              <li key={c} className="rounded-md bg-subtle px-2.5 py-1.5">
                {c}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={copyCodes}>
              {copied ? 'Đã chép' : 'Chép'}
            </Button>
            <Button variant="secondary" onClick={downloadCodes}>
              Tải tệp .txt
            </Button>
          </div>
          <label className="mt-4 flex items-start gap-2 text-fg">
            <input
              type="checkbox"
              className="mt-1"
              checked={saved}
              onChange={(e) => setSaved(e.target.checked)}
            />
            <span>Tôi đã lưu mã dự phòng ở nơi an toàn.</span>
          </label>
          <div className="mt-5 flex justify-end">
            <Button onClick={onClose} disabled={!saved}>
              Xong
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
