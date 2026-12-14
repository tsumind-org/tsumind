import React, { useState } from 'react';
import { Icon } from './Icon';

// Dải lệnh dùng chung (DS-05, UX3-c2): một dòng lệnh shell + nút Chép. Dùng cho thẻ app (`InstallCommands`),
// `/install` và khối mã cài đặt. Quy tắc:
// - Nút Chép LUÔN chép nguyên `cmd`; `display` chỉ đổi phần hiện (vd. rút gọn "… scoop install x" trên thẻ hẹp).
// - Dấu nhắc (`$`, `PS>`) là trang trí `aria-hidden` và nằm NGOÀI chuỗi được chép.
// - Trạng thái "Đã chép" đọc qua `aria-live="polite"`; clipboard bị chặn thì lệnh vẫn hiện để chép tay.
// - `wrap`: xuống dòng cả lệnh (trang rộng); mặc định cắt một dòng + `title` hiện nguyên lệnh.
type Props = {
  cmd: string;
  /** Phần hiện ra; mặc định là `cmd`. */
  display?: string;
  /** Nhãn kênh hiện trước lệnh (vd. "Scoop"). */
  label?: string;
  /** Dấu nhắc trang trí, vd. "$" hoặc "PS>". */
  prompt?: string;
  /** Tên truy cập của nút Chép, vd. "Sao chép lệnh Scoop cài TsuFiles". */
  copyLabel: string;
  wrap?: boolean;
  className?: string;
};

export const CommandStrip = ({
  cmd,
  display,
  label,
  prompt,
  copyLabel,
  wrap = false,
  className = '',
}: Props) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard bị chặn (HTTP thường, iframe): lệnh vẫn hiện nguyên văn để chép tay.
    }
  };
  return (
    <div
      className={`flex ${wrap ? 'items-start' : 'items-center'} gap-2 rounded-md border border-line bg-subtle py-1 pl-3 pr-1 font-mono text-xs text-fg-secondary ${className}`}
    >
      {label && <span className={`shrink-0 text-link ${wrap ? 'py-1' : ''}`}>{label}</span>}
      {prompt && (
        <span
          className={`shrink-0 select-none text-fg-muted ${wrap ? 'py-1' : ''}`}
          aria-hidden="true"
        >
          {prompt}
        </span>
      )}
      <code
        className={`min-w-0 flex-1 ${wrap ? 'whitespace-pre-wrap break-all py-1' : 'truncate'}`}
        title={wrap ? undefined : cmd}
      >
        {display ?? cmd}
      </code>
      <button
        type="button"
        onClick={copy}
        className="inline-flex h-7 shrink-0 items-center gap-1 self-start rounded px-2 text-fg-secondary hover:bg-hovered hover:text-fg"
        aria-label={copyLabel}
      >
        <Icon name={copied ? 'check' : 'copy'} size={14} />
        <span aria-live="polite">{copied ? 'Đã chép' : 'Chép'}</span>
      </button>
    </div>
  );
};
