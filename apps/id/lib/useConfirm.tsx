import React, { useCallback, useState } from 'react';
import { ConfirmDialog } from '@tsumind/ui';

/**
 * Hỏi xác nhận bằng `ConfirmDialog` (ST-07) với cách gọi gần như `confirm()` cũ: `ask({...})` mở hộp, bấm nút chính
 * thì chạy `run`. Một hộp cho cả trang - trang Cài đặt không bao giờ cần hai hộp xác nhận cùng lúc.
 */
export type ConfirmRequest = {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  requireText?: string;
  run: () => void | Promise<void>;
};

export function useConfirm() {
  const [req, setReq] = useState<ConfirmRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const cancel = useCallback(() => {
    if (!busy) setReq(null);
  }, [busy]);

  const confirm = async () => {
    if (!req) return;
    setBusy(true);
    try {
      // Đóng hộp TRƯỚC khi chạy: `run` có thể mở hộp xác thực lại (step-up) - hai hộp chồng nhau thì Escape đóng nhầm.
      const run = req.run;
      setReq(null);
      await run();
    } finally {
      setBusy(false);
    }
  };

  const dialog = (
    <ConfirmDialog
      open={!!req}
      title={req?.title ?? ''}
      confirmLabel={req?.confirmLabel ?? ''}
      danger={req?.danger}
      busy={busy}
      requireText={req?.requireText}
      onConfirm={confirm}
      onCancel={cancel}
    >
      {req?.body}
    </ConfirmDialog>
  );

  return { ask: setReq as (r: ConfirmRequest) => void, dialog, busy };
}
