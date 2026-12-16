import React, { useCallback, useState } from 'react';
import { Modal } from './Modal';

// Lối vào "Đồng hành" ở chân trang (Phase ECO-d, ADR-0038). Vẫn là <a> thật: không có JS, bấm kèm phím
// bổ trợ hay mở tab mới thì đi thẳng tới trang. Bấm thường ⇒ modal "Mời tác giả ly cà phê",
// lời văn nguyên văn theo mẫu UNG_HO_VA_MO_NGOAI_APP.md mục 2; không số tài khoản, QR hay số tiền.
// Không tự bật (PRODUCT_POLICY 3.8).
export const UngHoLink = ({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const btn =
    'inline-flex min-h-11 items-center rounded-md px-sp4 text-sm font-semibold transition-colors';
  return (
    <>
      <a
        href={href}
        className={className}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          if (window.location.pathname === '/ung-ho') return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        {label}
      </a>
      <Modal open={open} onClose={close} title="Mời tác giả ly cà phê" closeButton={false}>
        <p>
          TsuMIND miễn phí và không quảng cáo. Nếu TsuMIND giúp bạn tiết kiệm thời gian, hãy mời tác
          giả một ly cà phê để có thêm động lực duy trì và phát triển TsuMIND.
        </p>
        <p className="mt-3">
          Đồng hành là tự nguyện và không mở khoá gì thêm: mọi tính năng vẫn miễn phí cho tất cả mọi
          người.
        </p>
        <p className="mt-3">Kênh đồng hành chỉ được công bố tại tsumind.com.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-sp2">
          <button
            type="button"
            onClick={close}
            className={`${btn} text-fg-secondary hover:bg-hovered hover:text-fg`}
          >
            Đóng
          </button>
          <a href={href} className={`${btn} border border-control text-fg hover:bg-hovered`}>
            Mở trang đồng hành
          </a>
        </div>
      </Modal>
    </>
  );
};
