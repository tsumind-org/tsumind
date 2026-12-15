import React from 'react';
import { Layout, ECOSYSTEM_APPS, MAIN_URL } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { OPERATOR } from '../lib/legal';

// `/gioi-thieu` (chủ dự án yêu cầu 15/12/2026): TsuMIND là ai, các tên gọi trước đây, mốc đổi tên. Nội dung về
// danh tính do chủ dự án cung cấp (bản 15/12/2026 tối: `gioi-thieu-tsumind.txt`) - đừng tự thêm thành tích, năm
// hoạt động hay tên cộng đồng. Trang TĨNH; số ứng dụng suy từ `ecosystem.ts`, không gõ tay.
const FORMER_NAMES = ['tsudev', 'b4djl1h', 'yiaoling', 'Bảo Di Linh'];

const DESCRIPTION =
  'TsuMIND (trước đây là TsuDEV) kết hợp kinh nghiệm 10 năm đóng góp cho các dự án mã nguồn mở cùng việc ứng dụng AI để xây dựng hệ sinh thái phần mềm phục vụ công việc hằng ngày, tối ưu cho người Việt.';

// Lịch sử các tên gọi và đóng góp - đúng thứ tự, đúng chữ chủ dự án gửi. Dòng HUTECH IT Open Day 2017 trong bản
// gửi còn chỗ trống (tên dự án, tên đơn vị) - chỉ đăng phần đã có, chờ chủ dự án bổ sung.
const HISTORY: { name: string; items: { time: string; text: string }[] }[] = [
  {
    name: 'YiaoLing',
    items: [
      {
        time: '2016',
        text: 'Nhân viên thiết kế đồ hoạ 2D-3D (PouYuen Việt Nam); thành viên Food4Rhino (food4rhino.com).',
      },
      { time: '2017 - 2019', text: 'Nhân viên lập trình Macro/Plugin Rhino 3D (POU CHEN GROUP).' },
      { time: '2017', text: 'Tham gia HUTECH IT Open Day.' },
    ],
  },
  {
    name: 'TsuDEV và Bảo Di Linh',
    items: [
      {
        time: '2018 - 2021',
        text: 'Tham gia phát triển các dự án phi lợi nhuận phục vụ cộng đồng, song song với các dự án có doanh thu dành cho doanh nghiệp nhỏ tại TP.HCM, Bình Dương và Đồng Nai.',
      },
    ],
  },
  {
    name: 'B4djl1h',
    items: [
      {
        time: '2020 - 06/2026',
        text: 'Thành viên thường xuyên của Hugging Face, GitLab, Midjourney, GitHub.',
      },
    ],
  },
  {
    name: 'TsuMIND',
    items: [{ time: '06/2026 - nay', text: 'Tên gọi chính thức hiện tại.' }],
  },
];

const PRINCIPLES = [
  {
    title: 'Dữ liệu ở lại thiết bị',
    text: 'Ứng dụng ưu tiên xử lý ngay trên máy của bạn.',
  },
  {
    title: 'Kiểm chứng được',
    text: 'Tệp cài đặt phát hành trên website có mã SHA-256 và chữ ký số để bạn tự đối chiếu trước khi cài.',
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
    ['Ngày công bố tên gọi', '01/06/2026'],
    ['Kinh nghiệm', '10 năm tham gia đóng góp cho các dự án mã nguồn mở'],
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
        description="Hệ sinh thái phần mềm phục vụ hiệu quả công việc hằng ngày, tối ưu nhất cho người Việt."
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Giới thiệu' }]}
      />
      <div className="mx-auto max-w-4xl space-y-12 px-4 py-8">
        <section aria-labelledby="ten-goi">
          <h2 id="ten-goi" className={h2}>
            Về TsuMIND
          </h2>
          <div className="mt-3 space-y-4 text-fg-secondary">
            <p>
              Trước sự phát triển nhanh chóng và không ngừng mở rộng của các mô hình ngôn ngữ lớn
              (LLM) và trí tuệ nhân tạo (AI), TsuDEV chính thức công bố và xác nhận tên gọi{' '}
              <strong className="font-semibold text-fg">TsuMIND</strong> vào ngày{' '}
              <time dateTime="2026-06-01">01/06/2026</time>.
            </p>
            <p>
              Với mục tiêu bắt kịp xu thế phát triển này, TsuMIND kết hợp kinh nghiệm 10 năm tham
              gia đóng góp cho các dự án mã nguồn mở cùng việc ứng dụng AI (Claude Code) để xây dựng
              và phát triển một hệ sinh thái phục vụ hiệu quả công việc hằng ngày, tối ưu nhất cho
              người Việt.
            </p>
            <p>Kể từ thời điểm này, các tên gọi trước đây sẽ không còn được sử dụng:</p>
          </div>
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
          <p className="mt-4 text-sm text-fg-muted">
            Một số địa chỉ và mã gói phần mềm cũ vẫn hoạt động để bản đã cài tiếp tục cập nhật được.
          </p>
        </section>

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

        <section aria-labelledby="lich-su">
          <h2 id="lich-su" className={h2}>
            Lịch sử các tên gọi và những đóng góp
          </h2>
          <ol className="mt-4 space-y-6 border-l border-line pl-6">
            {HISTORY.map((g) => (
              <li key={g.name} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[1.8rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-base"
                />
                <p className="font-medium text-fg">{g.name}</p>
                <dl className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-[8rem_1fr]">
                  {g.items.map((it) => (
                    <React.Fragment key={`${it.time}-${it.text}`}>
                      <dt className="font-mono text-sm text-fg-muted">{it.time}</dt>
                      <dd className="mb-2 text-fg-secondary sm:mb-0">{it.text}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="ma-nguon-mo">
          <h2 id="ma-nguon-mo" className={h2}>
            Cộng đồng mã nguồn mở
          </h2>
          <p className="mt-3 text-fg-secondary">
            Hệ sinh thái hiện có {ECOSYSTEM_APPS.length} ứng dụng,{' '}
            {open === ECOSYSTEM_APPS.length ? 'tất cả' : `trong đó ${open} ứng dụng`} công khai mã
            nguồn trên GitHub. Một số ứng dụng kế thừa từ dự án cộng đồng; số người đã góp sức được
            ghi ngay trên thẻ của từng ứng dụng ở{' '}
            <a className={link} href="/apps">
              danh sách ứng dụng
            </a>
            .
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
