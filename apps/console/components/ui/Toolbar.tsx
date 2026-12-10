import React, { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@tsumind/ui';

/**
 * Thanh công cụ phía trên vùng bản ghi (DATA_TABLE.md mục 3): ô tìm + bộ lọc bên trái, nút phụ bên phải. Bộ chọn
 * số bản ghi KHÔNG đặt ở đây - nó ở chân vùng bản ghi (`RecordFooter`).
 */
export function Toolbar({ children, end }: { children?: React.ReactNode; end?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">{children}</div>
      {end && <div className="flex shrink-0 flex-wrap items-center gap-2">{end}</div>}
    </div>
  );
}

const control =
  'h-8 rounded-md border border-line-control bg-surface text-sm text-fg ' +
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus ' +
  'disabled:opacity-50';

/** Độ trễ gõ trước khi gọi tìm - đủ để không bắn một lượt gọi máy chủ cho mỗi phím. */
const SEARCH_DEBOUNCE_MS = 300;

type SearchInputProps = {
  /** Nhãn cho trình đọc màn hình (placeholder không phải nhãn). */
  label: string;
  /** Giá trị đã áp (từ URL/trạng thái cha). Đổi từ ngoài (vd. "Xoá bộ lọc") thì ô tự cập nhật theo. */
  value: string;
  /** Gọi sau khi ngừng gõ `SEARCH_DEBOUNCE_MS`, hoặc ngay khi Enter / bấm xoá. */
  onSearch: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export function SearchInput({
  label,
  value,
  onSearch,
  placeholder = 'Tìm…',
  className = '',
}: SearchInputProps) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  // Đồng bộ theo prop trong render (so với lần trước), không trong effect - CLAUDE.md "Hook dữ liệu".
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }
  const onSearchRef = useRef(onSearch);
  useEffect(() => {
    onSearchRef.current = onSearch;
  });
  useEffect(() => {
    if (draft === value) return;
    const t = setTimeout(() => onSearchRef.current(draft.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [draft, value]);

  return (
    <div className={`relative w-full sm:w-64 ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-fg-muted">
        <Icon name="search" size={14} />
      </span>
      <input
        id={id}
        type="search"
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSearch(draft.trim());
          if (e.key === 'Escape' && draft) {
            setDraft('');
            onSearch('');
          }
        }}
        className={`${control} w-full pl-8 pr-2`}
      />
    </div>
  );
}

type FilterSelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Mục đầu nên là "Tất cả" với `value: ''`. */
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
};

/** Bộ lọc dạng `<select>` thật có nhãn hiện - đủ vai trò ARIA mà không phải dựng tay (DATA_TABLE.md mục 7). */
export function FilterSelect({ label, value, onChange, options, disabled }: FilterSelectProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-1">
      <label htmlFor={id} className="text-xs text-fg-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${control} max-w-full pl-2 pr-7`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

type DateInputProps = {
  label: string;
  /** `YYYY-MM-DD` hoặc rỗng. */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
};

/** Ô chọn ngày của bộ lọc khoảng ngày - `<input type="date">` thật, cùng khuôn với `FilterSelect`. */
export function DateInput({ label, value, onChange, min, max }: DateInputProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-1">
      <label htmlFor={id} className="text-xs text-fg-muted">
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        min={min || undefined}
        max={max || undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${control} px-2`}
      />
    </div>
  );
}
