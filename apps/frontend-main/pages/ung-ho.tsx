import React from 'react';
import { Layout, Icon } from '@tsumind/ui';
import Seo from '../components/Seo';
import { useRouter } from 'next/router';
import { DongHanhQr } from '../components/DongHanhQr';
import { LyCaPhe } from '../components/LyCaPhe';
import { KENH, KENH_QUOC_TE } from '../lib/ungHo';
import { tenSanPham } from '../lib/vietQrSoTien';

// Trang "Mời tác giả ly cà phê" (nút "Đồng hành") TRUNG TÂM của hệ sinh thái TsuMIND, giữ đường dẫn
// /ung-ho (ADR-0038: bản app đã cài mở đúng địa chỉ này). Ứng dụng và `.github/FUNDING.yml` chỉ MỞ
// trang này - không nhúng số tài khoản vào bản build, nên đổi kênh không cần phát hành lại app.
//
// Trang TĨNH: dữ liệu ở data/ung-ho.json, kiểm ở lib/ungHo.ts lúc build. Ảnh QR là tệp cùng origin
// (CSP `img-src 'self'`), không gọi dịch vụ QR bên thứ ba lúc chạy. Thông tin chuyển khoản luôn có
// bản CHỮ chọn được (trình đọc màn hình, máy không quét được QR).
export default function UngHoPage() {
  // Trang tĩnh: `?app=` chỉ có sau khi hydrate. Slug lạ ⇒ hiện như không có tham số.
  const { query } = useRouter();
  const ten = tenSanPham(query.app);
  const app = ten ? String(query.app) : undefined;
  const kenh = KENH[0]!;

  return (
    <Layout active="/ung-ho" bare>
      <Seo
        title="Mời tác giả ly cà phê"
        path="/ung-ho"
        description="Đồng hành cùng TsuMIND bằng chuyển khoản VietQR, PayPal hoặc GitHub Sponsors - tự nguyện, tới thẳng tác giả, không đổi lấy hàng hoá, dịch vụ hay quyền lợi nào."
      />
      <header className="mx-auto max-w-3xl px-4 pt-12 text-center">
        <div className="flex justify-center">
          <LyCaPhe size={80} />
        </div>
        <h1 className="mt-3 text-3xl font-bold text-fg">Mời tác giả ly cà phê</h1>
        <p className="mx-auto mt-3 max-w-prose text-base text-fg-secondary">
          Tất cả công cụ tại TsuMIND đều miễn phí và không quảng cáo khó chịu. Nếu các tiện ích này
          giúp tiết kiệm thời gian của bạn, hãy mời mình một ly cà phê để có thêm động lực duy trì
          server nhé!
        </p>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-10">
        <DongHanhQr key={app ?? ''} kenh={kenh} app={app} ten={ten} />

        <section
          className="mt-8 rounded-lg border border-line bg-surface p-6 md:p-8"
          aria-labelledby="dong-hanh-quoc-te"
        >
          <h2 id="dong-hanh-quoc-te" className="text-xl font-semibold text-fg">
            Đồng hành từ nước ngoài
          </h2>
          <p className="mt-1.5 text-sm text-fg-secondary">
            Mời tác giả một ly cà phê qua nền tảng quốc tế. Bạn sẽ rời tsumind.com; nền tảng có thể
            thu phí và quy đổi tiền tệ.
          </p>
          <ul className="mt-5 flex flex-wrap gap-3">
            {KENH_QUOC_TE.filter((k) => k.bat).map((k) => (
              <li key={k.ten}>
                <a
                  href={k.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md border border-control px-4 text-sm font-semibold text-fg transition-colors hover:bg-hovered"
                >
                  <Icon name={k.icon} size={18} />
                  {k.ten}
                  <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (mở tab mới)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10 grid gap-6 md:grid-cols-2" aria-label="Câu hỏi thường gặp">
          <div>
            <h2 className="text-base font-semibold text-fg">
              Ứng dụng có hỏi xin đồng hành không?
            </h2>
            <p className="mt-1.5 text-sm text-fg-secondary">
              Ứng dụng desktop và Android chỉ có một nút mở trang này trên trình duyệt - không chứa
              số tài khoản hay mã QR trong bản cài. Bản iOS không có lối vào đồng hành.
            </p>
          </div>
          <div>
            <h2 className="text-base font-semibold text-fg">Làm sao biết đúng tài khoản?</h2>
            <p className="mt-1.5 text-sm text-fg-secondary">
              Trước khi xác nhận chuyển khoản, hãy đối chiếu tên chủ tài khoản hiện trong ứng dụng
              ngân hàng với tên in trên trang này ({kenh.chuTaiKhoan}). Về phía trang: mã QR được
              kiểm tự động mỗi lần dựng - phải chuyển tới đúng số tài khoản in bằng chữ, và ảnh QR
              được ghim mã băm SHA-256; mã kèm số tiền được trình duyệt đối chiếu với cùng tài khoản
              đó trước khi hiện.
            </p>
          </div>
        </section>
      </div>
    </Layout>
  );
}
