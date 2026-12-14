import React from 'react';

/**
 * Nút "Thêm vào lệnh cài" trên thẻ sản phẩm (chọn nhiều để lấy một lệnh cài gộp) - PG-05, F-12.
 *
 * Là `<button aria-pressed>` có NHÃN HIỆN (TDD v2 mục 7.3): vòng tròn cũ không chú thích nên người dùng không biết
 * bấm vào để làm gì. Vòng tròn giữ làm dấu trạng thái (trang trí, `aria-hidden`); tên truy cập là nhãn hiện + tên
 * sản phẩm (`sr-only`) để mỗi nút trong lưới phân biệt được. Bàn phím: Tab, Space/Enter như nút gốc.
 */
export default function SelectCircle({
  checked,
  onChange,
  name,
}: {
  checked: boolean;
  onChange: () => void;
  /** Tên sản phẩm - chỉ cho trình đọc màn hình, nhãn hiện đã đủ nghĩa trong thẻ. */
  name: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={onChange}
      data-select-circle
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border pl-1.5 pr-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
        checked
          ? 'border-primary bg-subtle text-fg'
          : 'border-line-control bg-surface text-fg-secondary hover:bg-hovered hover:text-fg'
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full border-2 ${
          checked
            ? 'border-primary bg-primary text-on-primary'
            : 'border-line-control bg-surface text-transparent'
        }`}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4.5 12.5l5 5 10-10"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {checked ? 'Đã thêm vào lệnh cài' : 'Thêm vào lệnh cài'}
      <span className="sr-only"> {name}</span>
    </button>
  );
}

/**
 * Bấm vào VÙNG TRỐNG của thẻ để chọn/bỏ chọn - như winstall. Bỏ qua cú bấm rơi vào
 * phần tử tương tác (liên kết, nút, ô nhập, khối lệnh để chép) và cú kéo bôi đen chữ,
 * để người dùng vẫn chép được lệnh/mô tả mà không vô tình đổi lựa chọn.
 */
export function toggleOnCardClick(e: React.MouseEvent<HTMLElement>, toggle: () => void) {
  const t = e.target as HTMLElement;
  if (t.closest('a, button, input, label, select, textarea, code, [data-no-card-toggle]')) return;
  const sel = typeof window !== 'undefined' ? window.getSelection?.() : null;
  if (sel && sel.toString().length > 0) return;
  toggle();
}
