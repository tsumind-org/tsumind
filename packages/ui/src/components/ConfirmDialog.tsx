import React, { useState } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Modal } from './Modal';

/**
 * Hộp xác nhận (TDD v2 mục MD, ST-07, AD-04) thay `window.confirm`: hộp của trình duyệt không theo giao diện, không
 * dịch được nút và chặn cả luồng JavaScript. Một hành động chính + Huỷ; Escape và bấm nền = Huỷ (qua `Modal`).
 *
 * `requireText` (MD-10): hành động không đảo ngược được (xoá tài khoản) bắt gõ lại đúng chuỗi trước khi nút chính bật.
 * So khớp chính xác, không cắt khoảng trắng hay hạ chữ: thứ người dùng gõ phải là thứ họ đọc thấy.
 */
export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  children?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Hành động phụ (vd. "Tải bản mới") đặt giữa Huỷ và hành động chính. */
  extra?: React.ReactNode;
  /** Chuỗi người dùng phải gõ lại để mở khoá nút chính. */
  requireText?: string;
  /** Nhãn ô gõ lại; mặc định nêu chính chuỗi cần gõ. */
  requireLabel?: string;
};

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Huỷ',
  danger,
  busy,
  onConfirm,
  onCancel,
  extra,
  requireText,
  requireLabel,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState('');
  // Đặt lại ô gõ mỗi lần đóng - chỉnh trong render (so với lần trước), không trong effect (react-hooks 7).
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setTyped('');
  }
  const locked = requireText !== undefined && typed !== requireText;

  return (
    <Modal open={open} onClose={onCancel} title={title} closeButton={false}>
      <div className="text-sm text-fg-secondary">{children}</div>
      {requireText !== undefined && (
        <Input
          className="mt-4"
          label={requireLabel ?? `Gõ "${requireText}" để xác nhận`}
          value={typed}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTyped(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {cancelLabel}
        </Button>
        {extra}
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={onConfirm}
          disabled={busy || locked}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
