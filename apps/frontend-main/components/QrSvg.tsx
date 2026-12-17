import React, { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/**
 * Vẽ mã QR thành SVG INLINE bằng phần tử React (một `<path>`), không `dangerouslySetInnerHTML`,
 * không ảnh `data:` và không gọi dịch vụ QR bên thứ ba - hợp CSP `img-src 'self'` và không để
 * lộ mã thanh toán của người dùng ra ngoài.
 *
 * Mức sửa lỗi M, vùng lặng 4 ô (chuẩn ISO/IEC 18004). Luôn nền trắng/ô đen ở CẢ hai chế độ:
 * ứng dụng ngân hàng không quét được mã đảo màu.
 */
function duongQr(value: string) {
  const q = qrcode(0, 'M');
  q.addData(value, 'Byte');
  q.make();
  const count = q.getModuleCount();
  let path = '';
  for (let r = 0; r < count; r++)
    for (let c = 0; c < count; c++) if (q.isDark(r, c)) path += `M${c + 4} ${r + 4}h1v1h-1z`;
  return { d: path, n: count + 8 };
}

// Ảnh JPG để tải về (chủ dự án 17/12/2026: thư viện ảnh của nhiều điện thoại không mở SVG). Vẽ bằng canvas ngay trong
// trình duyệt, không gửi mã đi đâu. Mỗi ô QR là số nguyên điểm ảnh nên nén JPEG không nhoè mép. `dong` là các dòng chữ
// in dưới mã để người nhận ảnh đối chiếu tài khoản.
export async function qrJpg(value: string, dong: string[] = []): Promise<Blob> {
  const { d, n } = duongQr(value);
  const o = Math.floor(1024 / n);
  const canh = o * n;
  const caoDong = 44;
  const canvas = document.createElement('canvas');
  canvas.width = canh;
  canvas.height = canh + (dong.length ? dong.length * caoDong + 32 : 0);
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Trình duyệt không hỗ trợ canvas');
  // JPG không có nền trong suốt: thiếu bước này nền thành đen.
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#000000';
  g.save();
  g.scale(o, o);
  g.fill(new Path2D(d));
  g.restore();
  g.font = '600 28px "Be Vietnam Pro", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  dong.forEach((chu, i) => g.fillText(chu, canh / 2, canh + caoDong * (i + 0.5), canh - 48));
  return new Promise((ok, hong) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : hong(new Error('Không tạo được ảnh JPG'))),
      'image/jpeg',
      0.95
    )
  );
}

export function QrSvg({
  value,
  label,
  size = 232,
}: {
  value: string;
  label: string;
  size?: number;
}) {
  const { d, n } = useMemo(() => duongQr(value), [value]);

  return (
    <svg
      viewBox={`0 0 ${n} ${n}`}
      width={size}
      height={size}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className="block h-auto w-full"
    >
      <rect width={n} height={n} fill="#FFFFFF" />
      <path d={d} fill="#000000" />
    </svg>
  );
}
