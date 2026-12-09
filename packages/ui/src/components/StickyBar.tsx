import React, { useEffect, useRef } from 'react';
import { Button } from './Button';

/**
 * Thanh lưu dính (TDD v2 ST-04, mục 10.1): MỘT nút lưu cho cả trang, chỉ hiện khi form bẩn.
 *
 * - Rời trang khi còn thay đổi chưa lưu ⇒ hộp `beforeunload` của trình duyệt. Chỉ phủ điều hướng tải lại trang;
 *   vì thế liên kết trong `SettingsLayout` là `<a>` thường, không phải điều hướng phía client.
 * - Ctrl/⌘+S lưu (chặn hộp "Lưu trang" của trình duyệt) - chỉ khi bẩn, để phím tắt quen tay không làm gì lạ.
 * - Dòng trạng thái `role="status"` để trình đọc màn hình biết có thay đổi chưa lưu mà không cướp focus.
 */
export type StickyBarProps = {
  dirty: boolean;
  saving?: boolean;
  onSave: () => void;
  onReset: () => void;
  saveLabel?: string;
  message?: string;
};

export function StickyBar({
  dirty,
  saving = false,
  onSave,
  onReset,
  saveLabel = 'Lưu thay đổi',
  message = 'Có thay đổi chưa lưu',
}: StickyBarProps) {
  // Ref: trang cha truyền arrow mới mỗi lần vẽ; gắn lại listener sau mỗi lần gõ là thừa.
  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  });

  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Trình duyệt cũ chỉ hiện hộp khi `returnValue` có giá trị; nội dung bị bỏ qua.
      e.returnValue = '';
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!saving) saveRef.current();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dirty, saving]);

  return (
    <div role="status" aria-live="polite" className="sticky bottom-4 z-30 mt-6">
      {dirty && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-lg">
          <p className="text-sm text-fg">{message}</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onReset} disabled={saving}>
              Huỷ
            </Button>
            <Button onClick={onSave} disabled={saving}>
              {saving ? 'Đang lưu…' : saveLabel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
