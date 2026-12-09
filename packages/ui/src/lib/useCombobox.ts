import { useEffect, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';

/**
 * Combobox ARIA 1.2 dùng chung (TDD v2 mục 6.3, UI-03 + UI-04): ô nhập `role="combobox"` giữ focus, mục đang chọn
 * báo bằng `aria-activedescendant`; listbox có tên; `option` KHÔNG chứa liên kết lồng (F-P1-07) - bấm/Enter gọi
 * `onPick`. Dùng cho cả bảng lệnh Ctrl+K lẫn trang `/search`.
 *
 * Phím: ↑↓ chọn, Enter mở, Ctrl/⌘+Enter (hoặc Ctrl/⌘+bấm, bấm giữa) mở tab mới. Esc do nơi dùng quyết định
 * (bảng lệnh: đóng; `/search`: xoá ô).
 */
export function useCombobox({
  count,
  listId,
  onPick,
  autoFirst = false,
  resetKey,
}: {
  /** Số mục đang hiện (đếm phẳng qua mọi nhóm). */
  count: number;
  /** `id` của listbox; mục thứ i có `id` = `${listId}-${i}`. */
  listId: string;
  onPick: (index: number, newTab: boolean) => void;
  /** Chọn sẵn mục đầu mỗi khi danh sách đổi (bảng lệnh). Tắt ⇒ chưa chọn gì (`/search`). */
  autoFirst?: boolean;
  /** Đổi giá trị này (vd. đối tượng kết quả mới) ⇒ đặt lại mục chọn kể cả khi số mục không đổi. Mặc định: `count`. */
  resetKey?: unknown;
}) {
  const [active, setActive] = useState(autoFirst && count > 0 ? 0 : -1);
  // Danh sách đổi ⇒ đặt lại mục chọn. Chỉnh TRONG render (so với lần trước), không trong effect (react-hooks 7).
  const key = resetKey === undefined ? count : resetKey;
  const [lastKey, setLastKey] = useState<unknown>(key);
  if (key !== lastKey) {
    setLastKey(key);
    setActive(autoFirst && count > 0 ? 0 : -1);
  }
  const selected = active >= count ? -1 : active;

  // Cuộn mục đang chọn vào vùng nhìn thấy khi danh sách dài.
  useEffect(() => {
    if (selected < 0) return;
    document.getElementById(`${listId}-${selected}`)?.scrollIntoView({ block: 'nearest' });
  }, [selected, listId]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return; // đang gõ bộ gõ tiếng Việt (IME) - Enter thuộc về bộ gõ
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (count > 0) setActive((selected + 1) % count);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (count > 0) setActive(selected <= 0 ? count - 1 : selected - 1);
    } else if (e.key === 'Enter' && selected >= 0) {
      e.preventDefault();
      onPick(selected, e.ctrlKey || e.metaKey);
    }
  };

  const inputProps = {
    role: 'combobox' as const,
    'aria-expanded': count > 0,
    'aria-controls': listId,
    'aria-autocomplete': 'list' as const,
    'aria-activedescendant': selected >= 0 ? `${listId}-${selected}` : undefined,
    onKeyDown,
  };

  const optionProps = (i: number) => ({
    id: `${listId}-${i}`,
    role: 'option' as const,
    'aria-selected': i === selected,
    onMouseMove: () => {
      if (i !== selected) setActive(i);
    },
    onClick: (e: MouseEvent) => onPick(i, e.ctrlKey || e.metaKey),
    onAuxClick: (e: MouseEvent) => {
      if (e.button === 1) onPick(i, true);
    },
  });

  return { active: selected, setActive, inputProps, optionProps };
}
