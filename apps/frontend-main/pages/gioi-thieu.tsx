import React from 'react';
import { Layout, ECOSYSTEM_APPS, MAIN_URL } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { OPERATOR } from '../lib/legal';

// `/gioi-thieu` (chủ dự án yêu cầu 15/12/2026): TsuMIND là ai, các tên gọi trước đây, mốc đổi tên. Nội dung về
// danh tính do chủ dự án cung cấp - đừng tự thêm thành tích, năm hoạt động hay tên cộng đồng. Trang TĨNH; số ứng
// dụng suy từ `ecosystem.ts`, không gõ tay.
const FORMER_NAMES = ['tsudev', 'b4djl1h', 'yiaoling', 'Bảo Di Linh'];

const DESCRIPTION =
  'TsuMIND (trước đây là TsuDEV) là một thành viên trong cộng đồng lập trình của các dự án mã nguồn mở, xây dựng hệ sinh thái ứng dụng TsuMIND.';

const PRINCIPLES = [
  {
    title: 'Dữ liệu ở lại thiết bị',
    text: 'Ứng dụng ưu tiên xử lý ngay trên máy của bạn.',
  },
  {
    title: 'Kiểm chứng được',
    text: 'Bản phát hành đăng trên website có mã SHA-256 và chữ ký số để bạn tự đối chiếu trước khi cài.',
  },
  {
    title: 'Ghi công rõ ràng',
    text: 'Ứng dụng phát triển từ dự án khác ghi rõ dự án gốc và những người đã đóng góp.',
  },
];

const h2 = 'text-xl font-semibold text-fg';
const link = 'text-link underline';

export default function GioiThieuPage() {
  const open = ECOSYSTEM_APPS.filter((a) => a.openSource).length;
  const facts: [string, React.ReactNode][] = [
    ['Tên gọi chính thức', 'TsuMIND'],
    ['Người sáng lập', OPERATOR.owner],
    ['Vai trò', 'Thành viên cộng đồng lập trình của các dự án mã nguồn mở'],
    ['Nơi hoạt động', OPERATOR.address],
    [
      'GitHub',
      <a
        key="gh"
        className={link}
        href="https://github.com/tsumind-org"
        target="_blank"
        rel="noopener noreferrer"
      >
        tsumind-org<span className="sr-only"> (mở tab mới)</span>
      </a>,
    ],
    [
      'Liên hệ',
      <a key="mail" className={link} href={`mailto:${OPERATOR.email}`}>
        {OPERATOR.email}
      </a>,
    ],
    ['Kỹ năng và kinh nghiệm', 'Chờ cập nhật'],
  ];

  return (
    <Layout active="/gioi-thieu" bare>
      <Seo
        title="Giới thiệu"
        path="/gioi-thieu"
        description={DESCRIPTION}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          url: `${MAIN_URL}/gioi-thieu`,
          mainEntity: {
            '@type': 'Person',
            name: 'TsuMIND',
            alternateName: ['TsuDEV', ...FORMER_NAMES],
            description: DESCRIPTION,
            url: MAIN_URL,
            sameAs: ['https://github.com/tsumind-org'],
          },
        }}
      />
      <PageHeader
        width="narrow"
        title="Giới thiệu TsuMIND"
        description="TsuMIND (trước đây là TsuDEV) là một thành viên trong cộng đồng lập trình của các dự án mã nguồn mở."
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Giới thiệu' }]}
      />
      <div className="mx-auto max-w-4xl space-y-12 px-4 py-8">
        <section aria-labelledby="thong-tin">
          <h2 id="thong-tin" className={h2}>
            Thông tin chung
          </h2>
          <dl className="mt-4 grid gap-x-8 gap-y-1 border-t border-line pt-4 sm:grid-cols-[auto_1fr] sm:gap-y-3">
            {facts.map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="text-sm text-fg-muted">{k}</dt>
                <dd className="mb-3 text-fg sm:mb-0">{v}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>

        <section aria-labelledby="ten-goi">
          <h2 id="ten-goi" className={h2}>
            Tên gọi TsuMIND
          </h2>
          <p className="mt-3 text-fg-secondary">
            Ngày <time dateTime="2026-06-01">01/06/2026</time>, TsuDEV chính thức công bố và xác
            nhận tên gọi <strong className="font-semibold text-fg">TsuMIND</strong>. Trước đó,
            TsuMIND từng dùng các tên:
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {FORMER_NAMES.map((n) => (
              <li
                key={n}
                className="rounded-md border border-line bg-surface px-3 py-1 text-sm text-fg-secondary"
              >
                {n}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-fg-secondary">
            Các tên gọi trước đây sẽ không được sử dụng trong tương lai. Một số địa chỉ và mã gói
            phần mềm cũ vẫn hoạt động để bản đã cài tiếp tục cập nhật được.
          </p>
        </section>

        <section aria-labelledby="ma-nguon-mo">
          <h2 id="ma-nguon-mo" className={h2}>
            Cộng đồng mã nguồn mở
          </h2>
          <p className="mt-3 text-fg-secondary">
            Hệ sinh thái hiện có {ECOSYSTEM_APPS.length} ứng dụng,{' '}
            {open === ECOSYSTEM_APPS.length ? 'tất cả' : `trong đó ${open} ứng dụng`} công khai mã
            nguồn trên GitHub. Một số ứng dụng kế thừa từ dự án cộng đồng; những người đã góp sức
            được ghi nhận ở{' '}
            <a className={link} href="/team">
              trang Người đóng góp
            </a>
            .
          </p>
          <p className="mt-3">
            <a className={link} href="/apps">
              Xem các ứng dụng
            </a>
          </p>
        </section>

        <section aria-labelledby="nguyen-tac">
          <h2 id="nguyen-tac" className={h2}>
            Nguyên tắc làm sản phẩm
          </h2>
          <dl className="mt-4 grid gap-6 sm:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="border-t border-line pt-4">
                <dt className="font-medium text-fg">{p.title}</dt>
                <dd className="mt-2 text-sm text-fg-secondary">{p.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Layout>
  );
}
