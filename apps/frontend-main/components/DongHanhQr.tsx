import React, { useRef, useState } from 'react';
import { Icon } from '@tsumind/ui';
import { QrSvg, qrJpg } from './QrSvg';
import type { KenhUngHo } from '../lib/ungHo';
import {
  MUC_GOI_Y,
  MUC_NHAN,
  NAC_KEO,
  SO_TIEN_MAX,
  SO_TIEN_MIN,
  docNghin,
  kiemMaSoTien,
  laMaDoiSoat,
  noiDungChuyenKhoan,
  taoMaSoTien,
  viTriNac,
} from '../lib/vietQrSoTien';

const dong = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

// Dựng + kiểm mã tại chỗ. Lỗi (dữ liệu kênh hỏng) ⇒ null: trang lùi về mã tĩnh, không sập cả cây React.
function dungMa(soTien: number, noiDung: string) {
  try {
    return {
      payload: kiemMaSoTien(taoMaSoTien(soTien, noiDung), soTien, noiDung),
      soTien,
      noiDung,
    };
  } catch {
    return null;
  }
}

const nutMuc =
  'flex min-h-11 flex-col items-start rounded-md border px-3 py-2 text-left text-sm transition-colors';

// Vùng VietQR trang Đồng hành (ADR-0038 mục 2.2): QR cạnh mức chọn nhanh. Chưa chọn mức ⇒ mã tĩnh đã ghim SHA-256.
// Nội dung chuyển khoản (kèm mã đối soát) do máy chủ cấp MỘT lần ở lượt chọn đầu; sau đó đổi số tiền chỉ dựng lại mã
// ngay trong trình duyệt từ tài khoản ghim trong bản dựng, nên gõ hay kéo tới đâu mã đổi tới đó, không gọi mạng.
// Không mức nào chọn sẵn (PRODUCT_POLICY 3.7 điểm 3).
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
  const [nghin, setNghin] = useState<number | null>(null);
  const [noiDung, setNoiDung] = useState<string | null>(null);
  const [loiMa, setLoiMa] = useState('');
  const [loiTai, setLoiTai] = useState('');
  const dangXin = useRef(false);

  // Phản hồi phải trùng từng ký tự với mã dựng tại chỗ, lệch thì không dùng.
  const xinNoiDung = async () => {
    if (noiDung || dangXin.current) return;
    dangXin.current = true;
    setLoiMa('');
    try {
      const q = new URLSearchParams({ soTien: String(SO_TIEN_MIN) });
      if (app) q.set('app', app);
      const res = await fetch(`/api/ung-ho/vietqr?${q}`);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { payload?: unknown; maDoiSoat?: unknown };
      if (!laMaDoiSoat(data.maDoiSoat)) throw new Error('Mã đối soát không hợp lệ');
      const nd = noiDungChuyenKhoan(ten, data.maDoiSoat);
      kiemMaSoTien(data.payload, SO_TIEN_MIN, nd);
      setNoiDung(nd);
    } catch {
      setLoiMa('Chưa tạo được mã kèm số tiền. Bạn vẫn quét được mã không kèm số tiền.');
    } finally {
      dangXin.current = false;
    }
  };

  const tuyTam = nghin === null ? null : nghin * 1000;
  const soTien = chon === 'tuy' ? tuyTam : chon;
  const hopLe = soTien !== null && soTien >= SO_TIEN_MIN && soTien <= SO_TIEN_MAX;
  const kq = hopLe && noiDung ? dungMa(soTien, noiDung) : null;
  const loiSoTien =
    chon === 'tuy' && soTien !== null && !hopLe
      ? `Nhập số tiền từ ${dong(SO_TIEN_MIN)} đến ${dong(SO_TIEN_MAX)}.`
      : '';
  const loi = loiSoTien || loiMa || loiTai;

  const bam = (m: number | 'tuy') => {
    setChon(m);
    setLoiTai('');
    void xinNoiDung();
  };

  const doiNghin = (n: number | null) => {
    setNghin(n);
    setLoiTai('');
    void xinNoiDung();
  };

  const taiVe = async () => {
    setLoiTai('');
    const chu = [`${kenh.nganHang.split(' ')[0]} - ${kenh.soTaiKhoan}`, kenh.chuTaiKhoan];
    if (kq) chu.push(`Số tiền: ${dong(kq.soTien)}`, `Nội dung: ${kq.noiDung}`);
    try {
      const blob = await qrJpg(kq?.payload ?? kenh.vietqr.payload, chu);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = kq ? `tsumind-dong-hanh-${kq.soTien}.jpg` : 'tsumind-dong-hanh-vietqr.jpg';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setLoiTai('Chưa tạo được ảnh để tải. Bạn có thể chụp màn hình mã QR.');
    }
  };

  const rows = [
    { label: 'Ngân hàng', value: kenh.nganHang, mono: false },
    { label: 'Số tài khoản', value: kenh.soTaiKhoan, mono: true },
    { label: 'Chủ tài khoản', value: kenh.chuTaiKhoan, mono: true },
  ];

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
        <button
          type="button"
          onClick={() => void taiVe()}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-control px-3 text-sm font-semibold text-fg transition-colors hover:bg-hovered"
        >
          <Icon name="download" size={16} />
          Tải QR về máy
        </button>
        {kq && (
          <p className="mt-2 text-sm text-fg-secondary" aria-live="polite">
            Số tiền <strong className="font-semibold text-fg">{dong(kq.soTien)}</strong>, nội dung{' '}
            <span className="font-mono text-fg">{kq.noiDung}</span>. Sáu ký tự cuối là mã đối soát:
            giữ nguyên để tác giả tìm đúng giao dịch khi bạn cần hỏi lại.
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
              onClick={() => bam(m)}
              className={`${nutMuc} ${chon === m ? 'border-primary bg-subtle text-fg' : 'border-line text-fg-secondary hover:bg-hovered hover:text-fg'}`}
            >
              <span className="font-semibold">{MUC_NHAN[m]}</span>
              <span>{dong(m)}</span>
            </button>
          ))}
          <button
            type="button"
            aria-pressed={chon === 'tuy'}
            onClick={() => bam('tuy')}
            className={`${nutMuc} ${chon === 'tuy' ? 'border-primary bg-subtle text-fg' : 'border-line text-fg-secondary hover:bg-hovered hover:text-fg'}`}
          >
            <span className="font-semibold">Tùy tâm</span>
            <span>{tuyTam === null ? 'Nhập hoặc kéo số tiền bạn muốn' : dong(tuyTam)}</span>
          </button>
        </div>

        {chon === 'tuy' && (
          <div className="mt-3">
            <label htmlFor="dong-hanh-so-tien" className="block text-sm text-fg-secondary">
              Số tiền bạn muốn gửi
            </label>
            <div className="tsu-o-so-tien mt-1.5 flex min-h-11 max-w-64 items-center rounded-md border border-control bg-surface px-3 font-mono text-base">
              <input
                id="dong-hanh-so-tien"
                inputMode="numeric"
                autoComplete="off"
                maxLength={20}
                placeholder="50"
                value={nghin === null ? '' : nghin.toLocaleString('vi-VN')}
                onChange={(e) => doiNghin(docNghin(e.target.value))}
                aria-invalid={loiSoTien ? true : undefined}
                aria-describedby="dong-hanh-goi-y dong-hanh-loi"
                className="min-h-11 w-full min-w-0 bg-transparent text-right text-fg"
              />
              <span aria-hidden="true" className="shrink-0 text-fg-secondary">
                .000đ
              </span>
            </div>
            <p id="dong-hanh-goi-y" className="mt-1.5 text-xs text-fg-muted">
              Gõ phần nghìn: 50 là 50.000đ, 2.000 là 2.000.000đ. Hoặc kéo thanh bên dưới.
            </p>
            <input
              type="range"
              min={0}
              max={NAC_KEO.length}
              step={1}
              value={viTriNac(soTien)}
              onChange={(e) => {
                const n = NAC_KEO[Number(e.target.value) - 1];
                doiNghin(n === undefined ? null : n / 1000);
              }}
              aria-label="Kéo để chọn số tiền"
              aria-valuetext={soTien === null ? 'Chưa chọn' : dong(soTien)}
              className="mt-1 block h-11 w-full cursor-pointer"
              style={{ accentColor: 'var(--primary)' }}
            />
            <div aria-hidden="true" className="flex justify-between text-xs text-fg-muted">
              <span>Chưa chọn</span>
              <span>{dong(NAC_KEO[NAC_KEO.length - 1]!)}</span>
            </div>
          </div>
        )}
        <p id="dong-hanh-loi" className="mt-2 text-sm text-fg-secondary" role="status">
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
