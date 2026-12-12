import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../lib/useFocusTrap';

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  /** `id` của khối - nút mở trỏ tới bằng `aria-controls`. */
  id: string;
  /** Tên hộp thoại cho trình đọc màn hình (hiện ở đầu ngăn kéo). */
  title: string;
  side?: 'left' | 'right';
  children?: React.ReactNode;
};

/**
 * Ngăn kéo trượt từ cạnh màn hình (TDD v2 mục 12: MD-05 menu di động, MD-11 sửa nhanh). Là hộp thoại modal:
 * `role="dialog"` + `aria-modal` + `aria-labelledby`, bẫy focus, Esc đóng, bấm nền đóng, khoá cuộn nền, trả focus về
 * nút mở (`useFocusTrap`). Chỉ vẽ khi mở - không để lại nội dung ẩn trong cây truy cập.
 */
export const Drawer = ({ open, onClose, id, title, side = 'left', children }: DrawerProps) => {
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(open, panel, onClose);
  if (!open) return null;
  const titleId = `${id}-title`;
  // Vẽ ra `document.body`: SiteHeader có `backdrop-blur` ⇒ tạo khối chứa cho phần tử `fixed` con, nên `fixed inset-0`
  // chỉ phủ 64px của thanh header và ngăn kéo mất hết nội dung (lỗi menu di động chỉ còn chữ "Menu", 12/12/2026).
  const node = (
    <div className="fixed inset-0 z-modal">
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- nền trang trí; Esc và nút Đóng là đường thoát bằng bàn phím */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: 'var(--overlay)' }}
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`tsu-drawer tsu-drawer-${side} absolute inset-y-0 ${
          side === 'left' ? 'left-0 border-r' : 'right-0 border-l'
        } flex w-[min(20rem,86vw)] flex-col border-line bg-surface shadow-lg outline-hidden`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
          <p id={titleId} className="text-sm font-semibold text-fg">
            {title}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-subtle hover:text-fg"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-2">{children}</div>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? node : createPortal(node, document.body);
};
