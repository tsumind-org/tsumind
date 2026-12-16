import React, { useRef, useState } from 'react';
import { Icon } from '@tsumind/ui';
import { QrSvg, qrSvgText } from './QrSvg';
import type { KenhUngHo } from '../lib/ungHo';
import {
  MUC_GOI_Y,
  MUC_NHAN,
  SO_TIEN_MAX,
  SO_TIEN_MIN,
  docSoTien,
  kiemMaSoTien,
  noiDungChuyenKhoan,
} from '../lib/vietQrSoTien';

const dong = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

type KetQua = { payload: string; soTien: number; noiDung: string };

const nutMuc =
  'flex min-h-11 flex-col items-start rounded-md border px-3 py-2 text-left text-sm transition-colors';

// Vùng VietQR trang Đồng hành (ADR-0038 mục 2.2): QR cạnh mức chọn nhanh. Chưa chọn mức ⇒ hiện mã
// tĩnh đã ghim SHA-256; bấm mức ⇒ mã kèm số tiền do máy chủ sinh, trình duyệt kiểm lại rồi mới vẽ.
// Không mức nào chọn sẵn (PRODUCT_POLICY 3.7 điểm 3); bấm nhanh liên tiếp chỉ vẽ lần bấm cuối.
export function DongHanhQr({
  kenh,
  app,
  ten,
}: {
  kenh: KenhUngHo;
  app?: string;
  ten: string | null;
}) {
  const [chon, setChon] = useState<number | 'tuy' | null>(null);
  const [raw, setRaw] = useState('');
  const [kq, setKq] = useState<KetQua | null>(null);
  const [loi, setLoi] = useState('');
  const lan = useRef(0);

  const tao = async (v: string) => {
    const id = ++lan.current;
    const soTien = docSoTien(v);
    if (soTien === null) {
      setKq(null);
      setLoi(`Nhập số tiền từ ${dong(SO_TIEN_MIN)} đến ${dong(SO_TIEN_MAX)}.`);
      return;
    }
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
      if (id === lan.current) {
        setKq(null);
        setLoi('Chưa tạo được mã kèm số tiền. Bạn vẫn quét được mã không kèm số tiền.');
      }
    }
  };

  const bamMuc = (m: number) => {
    lan.current++;
    setChon(m);
    setRaw('');
    setKq(null);
    setLoi('');
    void tao(String(m));
  };

  const bamTuyTam = () => {
    lan.current++;
    setChon('tuy');
    setKq(null);
    setLoi('');
    if (raw) void tao(raw);
  };

  const taiVe = () => {
    const blob = kq ? new Blob([qrSvgText(kq.payload)], { type: 'image/svg+xml' }) : null;
    if (!blob || !kq) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsumind-dong-hanh-${kq.soTien}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const rows = [
    { label: 'Ngân hàng', value: kenh.nganHang, mono: false },
    { label: 'Số tài khoản', value: kenh.soTaiKhoan, mono: true },
    { label: 'Chủ tài khoản', value: kenh.chuTaiKhoan, mono: true },
  ];
  const nutPhu =
    'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-control px-3 text-sm font-semibold text-fg transition-colors hover:bg-hovered';

  return (
    <section
      className="mt-8 grid gap-8 rounded-lg border border-line bg-surface p-6 md:grid-cols-[auto_1fr] md:p-8"
      aria-labelledby="dong-hanh-vietqr"
    >
      <div className="mx-auto w-full max-w-64 md:mx-0">
        {/* Mã QR luôn nền trắng ở cả hai chế độ để ứng dụng ngân hàng quét được. */}
        <div className="rounded-lg bg-white p-3">
          {kq ? (
            <QrSvg value={kq.payload} label={`Mã QR chuyển khoản ${dong(kq.soTien)}`} />
          ) : (
            <img
              src={kenh.anhQr}
              width={232}
              height={232}
              alt={`Mã QR chuyển khoản ${kenh.nganHang.split(' ')[0]} ${kenh.soTaiKhoan}`}
              className="block h-auto w-full"
            />
          )}
        </div>
        <p className="mt-2 text-center text-xs text-fg-muted">VietQR · NAPAS 247</p>
        {kq ? (
          <button type="button" onClick={taiVe} className={`mt-3 ${nutPhu}`}>
            <Icon name="download" size={16} />
            Tải QR về máy
          </button>
        ) : (
          <a href={kenh.anhQr} download="tsumind-dong-hanh-vietqr.svg" className={`mt-3 ${nutPhu}`}>
            <Icon name="download" size={16} />
            Tải QR về máy
          </a>
        )}
        {kq && (
          <p className="mt-2 text-sm text-fg-secondary" aria-live="polite">
            Số tiền <strong className="font-semibold text-fg">{dong(kq.soTien)}</strong>, nội dung{' '}
            <span className="font-mono text-fg">{kq.noiDung}</span>.
          </p>
        )}
      </div>

      <div className="min-w-0">
        <h2 id="dong-hanh-vietqr" className="text-xl font-semibold text-fg">
          Chuyển khoản qua VietQR
        </h2>
        <p className="mt-1.5 text-sm text-fg-secondary">
          Quét mã bằng ứng dụng ngân hàng hoặc ví điện tử hỗ trợ VietQR/NAPAS 247. Chọn một mức để
          mã tự điền số tiền và nội dung chuyển khoản.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2" role="group" aria-label="Chọn nhanh mức">
          {MUC_GOI_Y.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={chon === m}
              onClick={() => bamMuc(m)}
              className={`${nutMuc} ${chon === m ? 'border-primary bg-subtle text-fg' : 'border-line text-fg-secondary hover:bg-hovered hover:text-fg'}`}
            >
              <span className="font-semibold">{MUC_NHAN[m]}</span>
              <span>{dong(m)}</span>
            </button>
          ))}
          <button
            type="button"
            aria-pressed={chon === 'tuy'}
            onClick={bamTuyTam}
            className={`${nutMuc} ${chon === 'tuy' ? 'border-primary bg-subtle text-fg' : 'border-line text-fg-secondary hover:bg-hovered hover:text-fg'}`}
          >
            <span className="font-semibold">Tùy tâm</span>
            <span>Nhập số tiền bạn muốn</span>
          </button>
        </div>

        {chon === 'tuy' && (
          <form
            className="mt-3"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void tao(raw);
            }}
          >
            <label htmlFor="dong-hanh-so-tien" className="block text-sm text-fg-secondary">
              Số tiền (₫)
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <input
                id="dong-hanh-so-tien"
                inputMode="numeric"
                autoComplete="off"
                maxLength={20}
                value={raw}
                onChange={(e) => {
                  lan.current++;
                  setRaw(e.target.value);
                  setKq(null);
                  setLoi('');
                }}
                aria-invalid={loi ? true : undefined}
                aria-describedby="dong-hanh-loi"
                className="min-h-11 w-full max-w-56 rounded-md border border-control bg-surface px-3 font-mono text-base text-fg"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-md border border-control px-4 text-sm font-semibold text-fg hover:bg-hovered"
              >
                Cập nhật mã
              </button>
            </div>
          </form>
        )}
        <p id="dong-hanh-loi" className="mt-2 text-sm text-fg-secondary" role="alert">
          {loi}
        </p>

        <dl className="mt-3 divide-y divide-line rounded-md border border-line">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center gap-3 px-4 py-3">
              <dt className="w-32 shrink-0 text-sm text-fg-secondary">{r.label}</dt>
              <dd
                className={`min-w-0 flex-1 break-words text-fg ${r.mono ? 'font-mono text-base' : 'text-sm'}`}
              >
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-fg-secondary">
          Đồng hành là tự nguyện, không đổi lấy hàng hoá, dịch vụ hay quyền lợi nào.
        </p>
      </div>
    </section>
  );
}
