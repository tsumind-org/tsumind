import React, { useRef, useState } from 'react';
import { QrSvg } from './QrSvg';
import {
  MUC_GOI_Y,
  SO_TIEN_MAX,
  SO_TIEN_MIN,
  docSoTien,
  kiemMaSoTien,
  noiDungChuyenKhoan,
} from '../lib/vietQrSoTien';

const dong = (n: number) => `${n.toLocaleString('vi-VN')} ₫`;

type KetQua = { payload: string; soTien: number; noiDung: string };

// Ô chọn số tiền + VietQR do máy chủ sinh. Không mức nào chọn sẵn (PRODUCT_POLICY 3.7).
export function UngHoSoTien({ app, ten }: { app?: string; ten: string | null }) {
  const [raw, setRaw] = useState('');
  const [kq, setKq] = useState<KetQua | null>(null);
  const [loi, setLoi] = useState('');
  const lan = useRef(0);

  const doi = (v: string) => {
    lan.current++;
    setRaw(v);
    setKq(null);
    setLoi('');
  };

  const tao = async (v: string) => {
    const soTien = docSoTien(v);
    if (soTien === null) {
      setKq(null);
      setLoi(`Nhập số tiền từ ${dong(SO_TIEN_MIN)} đến ${dong(SO_TIEN_MAX)}.`);
      return;
    }
    const id = ++lan.current;
    setLoi('');
    try {
      const q = new URLSearchParams({ soTien: String(soTien), ...(app ? { app } : {}) });
      const res = await fetch(`/api/ung-ho/vietqr?${q}`);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { payload?: unknown };
      const noiDung = noiDungChuyenKhoan(ten);
      const payload = kiemMaSoTien(data.payload, soTien, noiDung);
      if (id === lan.current) setKq({ payload, soTien, noiDung });
    } catch {
      if (id === lan.current)
        setLoi('Chưa tạo được mã QR. Bạn vẫn quét được mã không kèm số tiền ở trên.');
    }
  };

  const nut =
    'inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm text-fg-secondary transition-colors hover:bg-hovered hover:text-fg';

  return (
    <section
      className="mt-8 rounded-lg border border-line bg-surface p-6 md:p-8"
      aria-labelledby="ung-ho-so-tien"
    >
      <h2 id="ung-ho-so-tien" className="text-xl font-semibold text-fg">
        Mã QR kèm số tiền
      </h2>
      <p className="mt-1.5 text-sm text-fg-secondary">
        Không bắt buộc. Chọn hoặc nhập số tiền để ứng dụng ngân hàng điền sẵn số tiền và nội dung
        chuyển khoản. TsuMIND không xử lý thanh toán và không biết bạn có chuyển hay không.
      </p>
      <form
        className="mt-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void tao(raw);
        }}
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Mức gợi ý">
          {MUC_GOI_Y.map((m) => (
            <button
              key={m}
              type="button"
              className={nut}
              onClick={() => {
                doi(String(m));
                void tao(String(m));
              }}
            >
              {dong(m)}
            </button>
          ))}
        </div>
        <label htmlFor="ung-ho-so-tien-input" className="mt-4 block text-sm text-fg-secondary">
          Số tiền khác (₫)
        </label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          <input
            id="ung-ho-so-tien-input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={20}
            value={raw}
            onChange={(e) => doi(e.target.value)}
            aria-invalid={loi ? true : undefined}
            aria-describedby="ung-ho-so-tien-loi"
            className="min-h-11 w-full max-w-56 rounded-md border border-control bg-surface px-3 font-mono text-base text-fg"
          />
          <button type="submit" className={nut}>
            Tạo mã QR
          </button>
        </div>
        <p id="ung-ho-so-tien-loi" className="mt-2 text-sm text-fg-secondary" role="alert">
          {loi}
        </p>
      </form>
      <div aria-live="polite">
        {kq && (
          <div className="mt-4 w-full max-w-64">
            <div className="rounded-lg bg-white p-3">
              <QrSvg value={kq.payload} label={`Mã QR chuyển khoản ${dong(kq.soTien)}`} />
            </div>
            <p className="mt-2 text-sm text-fg-secondary">
              Số tiền <strong className="font-semibold text-fg">{dong(kq.soTien)}</strong>, nội dung{' '}
              <span className="font-mono text-fg">{kq.noiDung}</span>. Kiểm tên người nhận trong ứng
              dụng ngân hàng trước khi xác nhận.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
