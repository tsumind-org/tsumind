import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Bẫy focus cho lớp phủ (Drawer, bảng lệnh - TDD v2 MD-05, MD-30): khi `open`
 *   - ghi phần tử đang focus, đưa focus vào `initial` (hoặc phần tử focus được đầu tiên, hoặc chính khối);
 *   - Tab/Shift+Tab xoay vòng TRONG khối, không lọt ra trang phía sau;
 *   - Esc gọi `onClose`;
 *   - khoá cuộn nền, bù độ rộng thanh cuộn để trang không giật ngang;
 * khi đóng: trả focus về phần tử kích hoạt.
 */
export function useFocusTrap(
  open: boolean,
  box: RefObject<HTMLElement | null>,
  onClose: () => void,
  initial?: RefObject<HTMLElement | null>
) {
  // onClose của nơi gọi thường là hàm mới mỗi lần vẽ - giữ bản mới nhất trong ref để effect không chạy lại
  // (chạy lại = trả focus rồi lấy lại, nháy focus).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    const saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    root.style.overflow = 'hidden';
    if (gap > 0) root.style.paddingRight = `${gap}px`;

    const items = () =>
      Array.from(box.current?.querySelectorAll<HTMLElement>(FOCUSABLE) || []).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
    (initial?.current || items()[0] || box.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !box.current) return;
      const list = items();
      if (list.length === 0) {
        e.preventDefault();
        box.current.focus();
        return;
      }
      const first = list[0]!;
      const last = list[list.length - 1]!;
      const inside = box.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      root.style.overflow = saved.overflow;
      root.style.paddingRight = saved.paddingRight;
      prev?.focus();
    };
  }, [open, box, initial]);
}
