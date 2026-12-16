import React from 'react';

// Ly cà phê có hơi bốc lên (ADR-0038 mục 2.2, mẫu 1). SVG + CSS tự vẽ, không tải gì lúc chạy;
// `prefers-reduced-motion` thì đứng yên (xem .ly-ca-phe trong styles/globals.css).
export function LyCaPhe({ size = 72 }: { size?: number }) {
  return (
    <svg
      className="ly-ca-phe"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <path className="hoi" d="M22 20c-4-4 4-6 0-11" />
      <path className="hoi" d="M32 20c-4-4 4-6 0-11" />
      <path className="hoi" d="M42 20c-4-4 4-6 0-11" />
      <path className="tay" d="M48 30h4a6 6 0 010 14h-5" />
      <path className="ly" d="M12 26h38v12a14 14 0 01-14 14h-10a14 14 0 01-14-14z" />
      <ellipse className="ca" cx="31" cy="27" rx="17" ry="3" />
    </svg>
  );
}
