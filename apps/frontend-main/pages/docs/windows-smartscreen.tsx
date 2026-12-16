import React from 'react';
import { Layout } from '@tsumind/ui';
import Seo from '../../components/Seo';
import PageHeader from '../../components/PageHeader';

// `/docs/windows-smartscreen` (ECO-c): hướng dẫn từng nằm ở khối "Tải về rồi mà Windows cảnh báo?" cuối trang
// chủ, nay chỗ đó là hồ sơ tác giả. Trang TĨNH (route tĩnh thắng `docs/[slug].tsx`) - không phụ thuộc DB nên
// không bao giờ trống khi backend ngủ. DownloadModal trỏ tới đây; `test/hoSoTacGia.test.ts` canh liên kết.
// Linux tạm dừng (ADR-0009) nên không nhắc APT/DNF như khối cũ.

const h2 = 'text-xl font-semibold text-fg';
const link = 'text-link underline';
const code = 'rounded bg-subtle px-1.5 py-0.5 font-mono text-sm text-fg';

export default function WindowsSmartScreenPage() {
  return (
    <Layout active="/docs" bare>
      <Seo
        title="Windows cảnh báo khi cài ứng dụng"
        path="/docs/windows-smartscreen"
        description="Vì sao Windows SmartScreen cảnh báo tệp cài đặt của TsuMIND, cách cài an toàn bằng winget hoặc Scoop và cách tự kiểm SHA-256."
      />
      <PageHeader
        width="narrow"
        eyebrow="Tài liệu"
        title="Tải về rồi mà Windows cảnh báo?"
        description="Dự án cá nhân không có chứng chỉ ký mã thương mại, nên Windows SmartScreen có thể cảnh báo tệp cài đặt. Đây là cách cài an toàn."
        crumbs={[{ label: 'Tài liệu', href: '/docs' }, { label: 'Windows SmartScreen' }]}
      />
      <div className="mx-auto max-w-3xl space-y-10 px-4 py-8 text-fg-secondary">
        <section aria-labelledby="vi-sao">
          <h2 id="vi-sao" className={h2}>
            Vì sao có cảnh báo
          </h2>
          <p className="mt-3">
            SmartScreen cảnh báo mọi tệp chưa có chứng chỉ ký mã thương mại hoặc chưa đủ lượt tải để
            Windows nhận ra. Cảnh báo này không có nghĩa tệp bị nhiễm mã độc - nó chỉ nói Windows
            chưa biết nhà phát hành.
          </p>
        </section>

        <section aria-labelledby="goi">
          <h2 id="goi" className={h2}>
            Cách nên dùng: cài bằng lệnh
          </h2>
          <p className="mt-3">
            Cài qua winget hoặc Scoop thì trình quản lý gói tự kiểm SHA-256 của tệp với bản khai
            trước khi cài, không cần bạn tự đối chiếu. Lệnh cài của từng ứng dụng có ở trang{' '}
            <a className={link} href="/install">
              Cài bằng lệnh
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="tu-kiem">
          <h2 id="tu-kiem" className={h2}>
            Tải tệp cài đặt: tự kiểm trước khi chạy
          </h2>
          <ol className="mt-3 list-decimal space-y-3 pl-6">
            <li>
              Tải tệp từ trang ứng dụng trên tsumind.com hoặc từ website riêng của ứng dụng đó.
            </li>
            <li>
              Mở PowerShell ở thư mục chứa tệp và chạy{' '}
              <code className={code}>Get-FileHash .\tên-tệp.exe -Algorithm SHA256</code>.
            </li>
            <li>
              So chuỗi in ra với mã SHA-256 hiện trong hộp tải về của tsumind.com. Khác nhau ⇒ đừng
              chạy tệp, tải lại.
            </li>
            <li>
              Khớp mà SmartScreen vẫn hiện &quot;Windows đã bảo vệ PC của bạn&quot;: bấm{' '}
              <strong className="font-semibold text-fg">Thông tin thêm</strong>, kiểm tên tệp, rồi
              bấm <strong className="font-semibold text-fg">Vẫn chạy</strong>.
            </li>
          </ol>
          <p className="mt-4 text-sm text-fg-muted">
            Mã SHA-256 và chữ ký Ed25519 của mỗi bản phát hành do máy chủ tsumind.com tạo lúc niêm
            phong tệp - xem{' '}
            <a className={link} href="/security">
              Bảo mật
            </a>
            .
          </p>
        </section>
      </div>
    </Layout>
  );
}
