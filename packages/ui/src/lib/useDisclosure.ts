import { useEffect, useRef, useState } from 'react';
import type { FocusEvent } from 'react';

/**
 * Mẫu DISCLOSURE dùng chung (nút + `aria-expanded` + khối nội dung), KHÔNG phải `role="menu"`: menu ARIA đòi điều
 * hướng bằng phím mũi tên và bắt trình đọc màn hình đổi chế độ, trong khi các khối này chỉ là danh sách liên kết -
 * Tab đi qua là đủ (TDD v2 mục 6.2 + 6.4, MD-02).
 *
 * Mở/đóng bằng bấm (Enter/Space trên `<button>` là bấm). Hook KHÔNG mở bằng hover; nơi nào cần hover (mega-menu
 * "Hệ sinh thái", chủ dự án 15/12/2026) tự thêm và CHỈ cho `pointerType === 'mouse'` - cảm ứng vẫn bấm. Đóng khi: Esc (trả focus về nút), bấm ra ngoài, focus rời khỏi khối.
 */
export function useDisclosure<B extends HTMLElement = HTMLButtonElement>() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<B>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Gắn vào khối bọc: focus đi SANG một phần tử ngoài khối (Tab qua mục cuối) ⇒ đóng.
  //
  // `relatedTarget` rỗng = focus không tới phần tử nào: bấm vào chữ không focus được NGAY TRONG khối (dòng tên
  // tài khoản đầu menu - lỗi chủ dự án báo 16/12/2026: bấm vào tên là menu tự đóng), hoặc cửa sổ mất focus.
  // Không đóng ở đó: bấm ra ngoài đã có `mousedown` ở trên lo, Esc có `keydown`.
  const onBlur = (e: FocusEvent<HTMLElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && !e.currentTarget.contains(next)) setOpen(false);
  };

  return { open, setOpen, toggle: () => setOpen((v) => !v), box, btn, onBlur };
}
